-- PLN-T-020 · Esquema base de Planify (spec-pack/07 §2.1).
-- Tablas, CHECK y RLS activado en todas. Sin políticas todavía: hasta PLN-T-021 nadie lee ni escribe desde la web.
-- Las RPC, la vista v_historico_mensual y el trigger de meses_importados van en PLN-T-022.
-- Toda función usa search_path vacío y nombres con esquema (PLN-PA-078).

-- ---------------------------------------------------------------------------
-- Utilidades
-- ---------------------------------------------------------------------------
create function public.tocar_actualizado_en()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.actualizado_en := now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Perfiles y parámetros
-- ---------------------------------------------------------------------------
create table public.perfiles (
  id uuid primary key references auth.users (id) on delete cascade,
  nombre text not null,
  rol text not null check (rol in ('asesor', 'riesgos', 'comite')),
  creado_en timestamptz not null default now()
);
comment on table public.perfiles is 'Usuario de la web y su rol (PLN-RN-062).';

create table public.parametros (
  clave text primary key,
  valor numeric not null,
  descripcion text not null,
  creado_en timestamptz not null default now()
);
comment on table public.parametros is 'Parámetros ilustrativos del MVP (C-11). El factor no va aquí: sale de factores_capacidad.';

-- ---------------------------------------------------------------------------
-- Catálogos
-- ---------------------------------------------------------------------------
create table public.catalogo_distritos (
  distrito text primary key,
  provincia text not null,
  creado_en timestamptz not null default now()
);
comment on table public.catalogo_distritos is 'Los 9 distritos que soporta la API (GET /health).';

create table public.catalogo_ciiu (
  codigo text primary key check (codigo ~ '^[0-9]{4}$'),
  descripcion text not null,
  creado_en timestamptz not null default now()
);
comment on table public.catalogo_ciiu is 'Actividades de los 3 casos de demo (A-2).';

-- ---------------------------------------------------------------------------
-- Matriz de factores (PLN-RN-017)
-- ---------------------------------------------------------------------------
create table public.factores_capacidad (
  id uuid primary key default gen_random_uuid(),
  version text not null,
  ciiu text not null references public.catalogo_ciiu (codigo),
  producto text not null,
  monto_desde numeric(12, 2) not null check (monto_desde >= 0),
  monto_hasta numeric(12, 2) not null,
  factor numeric(4, 3) not null check (factor > 0 and factor < 1),
  vigente_desde date not null,
  vigente_hasta date,
  creado_en timestamptz not null default now(),
  check (monto_desde < monto_hasta),
  check (vigente_hasta is null or vigente_desde <= vigente_hasta)
);
comment on table public.factores_capacidad is 'Factor sugerido por CIIU × producto × rango de monto, con versión y vigencia (PLN-RN-017). Solo lectura para la web.';

-- Sin rangos superpuestos para la misma combinación vigente (trigger en lugar de la extensión btree_gist).
create function public.validar_rango_factor()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if exists (
    select 1
    from public.factores_capacidad f
    where f.id <> new.id
      and f.ciiu = new.ciiu
      and f.producto = new.producto
      and f.monto_desde < new.monto_hasta
      and new.monto_desde < f.monto_hasta
      and f.vigente_desde <= coalesce(new.vigente_hasta, 'infinity'::date)
      and new.vigente_desde <= coalesce(f.vigente_hasta, 'infinity'::date)
  ) then
    raise exception 'Rango de monto superpuesto para % · % en la misma vigencia', new.ciiu, new.producto
      using errcode = '23514';
  end if;
  return new;
end;
$$;

create trigger factores_capacidad_sin_superposicion
before insert or update on public.factores_capacidad
for each row execute function public.validar_rango_factor();

-- ---------------------------------------------------------------------------
-- Expedientes (PLN-RN-052, PLN-RN-060, PLN-RN-017, PLN-RN-018, PLN-RN-070…073)
-- ---------------------------------------------------------------------------
create table public.expedientes (
  id uuid primary key default gen_random_uuid(),
  codigo text not null unique check (codigo ~ '^EXP-[0-9]{4}-[0-9]{4}$'),
  estado text not null default 'en_captura' check (estado in (
    'en_captura', 'validado', 'entrevistado', 'proyectado', 'optimizado',
    'en_riesgos', 'en_comite', 'aprobado', 'rechazado', 'observado', 'descartado'
  )),
  asesor_id uuid not null references public.perfiles (id),
  -- Cliente: se queda en Supabase, nunca viaja a la API (PLN-RN-052, RN-072)
  cliente_nombres text not null,
  cliente_documento text check (cliente_documento !~ '[0-9]{8}'),
  estado_civil text check (estado_civil in ('soltero', 'casado', 'conviviente', 'divorciado', 'viudo')),
  -- Negocio
  negocio_nombre text,
  actividad text,
  ciiu text references public.catalogo_ciiu (codigo),
  distrito text references public.catalogo_distritos (distrito),
  provincia text,
  antiguedad_anios numeric(4, 1) check (antiguedad_anios >= 0),
  tiempo_sector_anios numeric(4, 1) check (tiempo_sector_anios >= 0),
  regimen text,
  -- Solicitud: monto y plazo pedidos no se sobrescriben; lo propuesto va aparte
  tipo_operacion text check (tipo_operacion in ('admision', 'ampliacion', 'recuperacion')),
  producto text,
  monto numeric(12, 2) not null check (monto > 0),
  plazo_meses integer not null check (plazo_meses in (6, 9, 12, 18, 24)),
  monto_propuesto numeric(12, 2) check (monto_propuesto > 0),
  plazo_propuesto integer check (plazo_propuesto in (6, 9, 12, 18, 24)),
  destino text,
  fecha_desembolso date,
  periodo_desde text check (periodo_desde ~ '^[0-9]{4}-(0[1-9]|1[0-2])$'),
  periodo_hasta text check (periodo_hasta ~ '^[0-9]{4}-(0[1-9]|1[0-2])$'),
  caso_demo text,
  -- Proyección y cronograma
  meses_sin_pago smallint not null default 0 check (meses_sin_pago between 0 and 2),
  factor_capacidad numeric(4, 3) check (factor_capacidad > 0 and factor_capacidad < 1),
  factor_sugerido numeric(4, 3) check (factor_sugerido > 0 and factor_sugerido < 1),
  factor_version text,
  factor_comentario text,
  -- Voluntad de pago y descarte
  voluntad_pago text not null default 'pendiente' check (voluntad_pago in ('pendiente', 'positiva', 'observada', 'negativa')),
  voluntad_comentario text check (
    voluntad_comentario !~ '[0-9]{8}'
    and voluntad_comentario !~ '9[0-9]{2}[ .-]?[0-9]{3}[ .-]?[0-9]{3}'
  ),
  motivo_descarte text check (motivo_descarte in (
    'voluntad_negativa', 'utilidad_no_positiva', 'no_es_oportunidad', 'cliente_desiste', 'otro'
  )),
  comentario_descarte text,
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now(),
  constraint periodo_en_orden check (periodo_desde is null or periodo_hasta is null or periodo_desde <= periodo_hasta),
  constraint factor_editado_con_comentario check (
    factor_capacidad is null or factor_sugerido is null or factor_capacidad = factor_sugerido
    or nullif(btrim(factor_comentario), '') is not null
  ),
  constraint descarte_completo check (
    (estado <> 'descartado')
    or (motivo_descarte is not null and nullif(btrim(comentario_descarte), '') is not null)
  )
);
comment on table public.expedientes is 'Expediente de crédito MYPE. Estados de PLN-RN-060; cambios de estado solo por RPC (PLN-T-022).';
create index expedientes_asesor_idx on public.expedientes (asesor_id);
create index expedientes_estado_idx on public.expedientes (estado);

create trigger expedientes_actualizado_en
before update on public.expedientes
for each row execute function public.tocar_actualizado_en();

create table public.referencias (
  id uuid primary key default gen_random_uuid(),
  expediente_id uuid not null references public.expedientes (id),
  fuente text not null check (fuente in (
    'historial_crediticio', 'redes_sociales', 'vecino', 'negocio_cercano', 'proveedor', 'cliente', 'trabajo', 'otra'
  )),
  resultado text not null check (resultado in ('positiva', 'negativa', 'observada')),
  comentario text not null check (btrim(comentario) <> ''),
  registrado_por uuid not null references public.perfiles (id),
  creado_en timestamptz not null default now()
);
create index referencias_expediente_idx on public.referencias (expediente_id);

-- ---------------------------------------------------------------------------
-- Datos del negocio (PLN-RN-020…027)
-- ---------------------------------------------------------------------------
create table public.archivos_importados (
  id uuid primary key default gen_random_uuid(),
  expediente_id uuid not null references public.expedientes (id),
  nombre text not null,
  ruta_storage text not null,
  mime text not null check (mime in (
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'text/csv'
  )),
  filas_leidas integer not null default 0 check (filas_leidas >= 0),
  filas_rechazadas integer not null default 0 check (filas_rechazadas >= 0),
  errores jsonb not null default '[]'::jsonb,
  subido_por uuid not null references public.perfiles (id),
  creado_en timestamptz not null default now()
);
create index archivos_importados_expediente_idx on public.archivos_importados (expediente_id);

create table public.meses_importados (
  id uuid primary key default gen_random_uuid(),
  expediente_id uuid not null references public.expedientes (id),
  archivo_id uuid references public.archivos_importados (id),
  mes text not null check (mes ~ '^[0-9]{4}-(0[1-9]|1[0-2])$'),
  ventas numeric(12, 2) not null check (ventas >= 0),
  costo_ventas numeric(12, 2) not null check (costo_ventas >= 0),
  gastos_negocio numeric(12, 2) not null check (gastos_negocio >= 0),
  un_archivo numeric(12, 2),
  saldo_disponible numeric(12, 2),
  fuente text,
  fuente_tipo text not null default 'documentado' check (fuente_tipo in ('documentado', 'estimado')),
  observacion text,
  valores_archivo jsonb,
  alerta text check (alerta in ('no_cuadra', 'estimado', 'fuera_de_periodo')),
  origen text not null default 'importado' check (origen in ('importado', 'manual')),
  estado text not null default 'pendiente' check (estado in ('pendiente', 'validado', 'excluido')),
  validado_por uuid references public.perfiles (id),
  validado_en timestamptz,
  creado_en timestamptz not null default now(),
  unique (expediente_id, mes)
);
comment on column public.meses_importados.saldo_disponible is 'Se guarda y se muestra; nunca se recalcula ni se envía a la API (PLN-RN-027).';

-- ---------------------------------------------------------------------------
-- Entrevista y alertas
-- ---------------------------------------------------------------------------
create table public.entrevista_turnos (
  id uuid primary key default gen_random_uuid(),
  expediente_id uuid not null references public.expedientes (id),
  orden smallint not null check (orden between 1 and 6),
  pregunta_id text,
  pregunta text not null,
  respuesta_texto text,
  dato_extraido jsonb,
  entrevista_actualizada jsonb,
  creado_en timestamptz not null default now(),
  unique (expediente_id, orden)
);

create table public.entrevistas (
  id uuid primary key default gen_random_uuid(),
  expediente_id uuid not null unique references public.expedientes (id),
  consolidado jsonb not null,
  origen text not null check (origen in ('ia', 'manual')),
  creado_en timestamptz not null default now()
);

create table public.alertas (
  id uuid primary key default gen_random_uuid(),
  expediente_id uuid not null references public.expedientes (id),
  origen text not null check (origen in ('entrevista', 'proyeccion', 'cronograma')),
  detalle text not null,
  creado_en timestamptz not null default now()
);
create index alertas_expediente_idx on public.alertas (expediente_id);

-- ---------------------------------------------------------------------------
-- Cálculos de la API (PLN-RN-064): cada respuesta se guarda como versión
-- ---------------------------------------------------------------------------
create table public.proyecciones (
  id uuid primary key default gen_random_uuid(),
  expediente_id uuid not null references public.expedientes (id),
  version integer not null check (version > 0),
  entrada jsonb not null,
  salida jsonb not null,
  creado_por uuid not null references public.perfiles (id),
  creado_en timestamptz not null default now(),
  unique (expediente_id, version)
);

create table public.cronogramas (
  id uuid primary key default gen_random_uuid(),
  expediente_id uuid not null references public.expedientes (id),
  proyeccion_id uuid not null references public.proyecciones (id),
  version integer not null check (version > 0),
  monto numeric(12, 2) not null check (monto > 0),
  plazo_meses integer not null check (plazo_meses in (6, 9, 12, 18, 24)),
  factor numeric(4, 3) not null check (factor > 0 and factor < 1),
  factor_version text,
  viable boolean not null,
  entrada jsonb not null,
  salida jsonb not null,
  creado_por uuid not null references public.perfiles (id),
  creado_en timestamptz not null default now(),
  unique (expediente_id, version)
);

create table public.reportes (
  id uuid primary key default gen_random_uuid(),
  expediente_id uuid not null references public.expedientes (id),
  cronograma_id uuid not null unique references public.cronogramas (id),
  entrada jsonb not null,
  salida jsonb not null,
  creado_en timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Decisiones y bitácora (PLN-RN-061, PLN-RN-063)
-- ---------------------------------------------------------------------------
create table public.decisiones (
  id uuid primary key default gen_random_uuid(),
  expediente_id uuid not null references public.expedientes (id),
  rol text not null check (rol in ('riesgos', 'comite')),
  decision text not null check (decision in ('conforme', 'observa', 'aprueba', 'rechaza')),
  comentario text,
  usuario_id uuid not null references public.perfiles (id),
  creado_en timestamptz not null default now(),
  constraint observa_con_comentario check (decision <> 'observa' or nullif(btrim(comentario), '') is not null)
);
create index decisiones_expediente_idx on public.decisiones (expediente_id);

create table public.bitacora (
  id bigserial primary key,
  expediente_id uuid not null references public.expedientes (id),
  usuario_id uuid references public.perfiles (id),
  evento text not null check (evento in (
    'expediente_creado', 'archivo_importado', 'mes_validado', 'mes_corregido', 'mes_excluido',
    'entrevista_respondida', 'entrevista_terminada', 'proyeccion_generada', 'cronograma_generado',
    'estado_retrocedido', 'reporte_generado', 'enviado_a_riesgos', 'decision_registrada',
    'referencia_registrada', 'voluntad_evaluada', 'expediente_descartado', 'meses_sin_pago_fijados',
    'factor_ajustado'
  )),
  detalle jsonb not null default '{}'::jsonb,
  creado_en timestamptz not null default now()
);
comment on table public.bitacora is 'Registro de auditoría (PLN-RN-063). El trigger que rechaza UPDATE y DELETE va en PLN-T-021.';
create index bitacora_expediente_idx on public.bitacora (expediente_id);

-- ---------------------------------------------------------------------------
-- RLS activado en todas las tablas. Sin políticas: nadie entra hasta PLN-T-021.
-- ---------------------------------------------------------------------------
alter table public.perfiles enable row level security;
alter table public.parametros enable row level security;
alter table public.catalogo_distritos enable row level security;
alter table public.catalogo_ciiu enable row level security;
alter table public.factores_capacidad enable row level security;
alter table public.expedientes enable row level security;
alter table public.referencias enable row level security;
alter table public.archivos_importados enable row level security;
alter table public.meses_importados enable row level security;
alter table public.entrevista_turnos enable row level security;
alter table public.entrevistas enable row level security;
alter table public.alertas enable row level security;
alter table public.proyecciones enable row level security;
alter table public.cronogramas enable row level security;
alter table public.reportes enable row level security;
alter table public.decisiones enable row level security;
alter table public.bitacora enable row level security;

-- Las funciones de este archivo son de triggers: nadie las llama directo.
revoke execute on function public.tocar_actualizado_en() from public, anon, authenticated;
revoke execute on function public.validar_rango_factor() from public, anon, authenticated;
