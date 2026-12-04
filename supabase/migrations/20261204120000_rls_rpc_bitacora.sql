-- PLN-T-021 + PLN-T-022 (+ RPC de T-065, T-067, T-070) · spec-pack/07 §2.1–§2.3 y §4.4, 03 RN-017…RN-073.
-- RLS por sesión, bitácora inmutable, trigger de meses_importados, vista v_historico_mensual,
-- funciones RPC de cada cambio de estado, perfil "Ver como" y preparación de la demo sin login (PLN-PA-080).
-- Todas las funciones: security definer, search_path vacío, nombres con esquema, sin permiso para public ni anon (PLN-PA-078).
-- Toda escritura de la web pasa por una RPC: las tablas no tienen políticas de insert, update ni delete.

-- ---------------------------------------------------------------------------
-- 0. Columnas que faltaban para la pantalla de registro y la validación
-- ---------------------------------------------------------------------------
alter table public.expedientes
  add column cliente_edad smallint check (cliente_edad between 18 and 100),
  add column trabajadores smallint check (trabajadores >= 0);

-- Lo calcula la BD (no la web): ventas − costo − gastos, para mostrar el cuadre (RN-021).
alter table public.meses_importados
  add column un_calculada numeric(12, 2) generated always as (ventas - costo_ventas - gastos_negocio) stored;

-- Momento exacto (no el de la transacción) para comparar cronogramas con observaciones (RN-066).
alter table public.cronogramas alter column creado_en set default clock_timestamp();
alter table public.decisiones alter column creado_en set default clock_timestamp();
alter table public.bitacora alter column creado_en set default clock_timestamp();

create sequence public.expedientes_codigo_seq;
revoke all on sequence public.expedientes_codigo_seq from public, anon, authenticated;

-- Plantilla del expediente de S/ 30,000 de la demo (PLN-PA-076). La llena supabase/seed.sql; nadie la lee desde la web.
create table public.plantillas_demo (
  clave text primary key,
  datos jsonb not null,
  creado_en timestamptz not null default now()
);
alter table public.plantillas_demo enable row level security;
comment on table public.plantillas_demo is 'Plantillas que rpc_preparar_demo copia a cada sesión nueva (PLN-PA-080). Sin políticas: solo las RPC la leen.';

-- ---------------------------------------------------------------------------
-- 1. Utilidades internas (no se conceden a nadie)
-- ---------------------------------------------------------------------------
create function public.rol_actual()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select p.rol from public.perfiles p where p.id = (select auth.uid());
$$;
comment on function public.rol_actual() is 'Perfil activo de la sesión ("Ver como", PLN-PA-080).';

create function public._resp(p_resultado int, p_mensaje text, p_extra jsonb default '{}'::jsonb)
returns jsonb
language sql
immutable
set search_path = ''
as $$
  select jsonb_build_object('resultado', p_resultado, 'mensaje', p_mensaje) || coalesce(p_extra, '{}'::jsonb);
$$;

create function public._param(p_clave text)
returns numeric
language sql
stable
security definer
set search_path = ''
as $$
  select valor from public.parametros where clave = p_clave;
$$;

create function public._bitacora(p_expediente uuid, p_evento text, p_detalle jsonb default '{}'::jsonb)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.bitacora (expediente_id, usuario_id, evento, detalle)
  values (p_expediente, (select auth.uid()), p_evento, coalesce(p_detalle, '{}'::jsonb));
$$;

-- Devuelve null si la sesión es Asesor, dueña del expediente y el estado está en la lista; si no, el motivo.
create function public._verificar_asesor(p_expediente uuid, p_estados text[])
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_estado text;
begin
  if (select auth.uid()) is null then
    return 'Sesión no válida';
  end if;
  if public.rol_actual() is distinct from 'asesor' then
    return 'Solo el perfil Asesor puede hacer este cambio';
  end if;
  select e.estado into v_estado
  from public.expedientes e
  where e.id = p_expediente and e.asesor_id = (select auth.uid())
  for update;
  if v_estado is null then
    return 'Expediente no encontrado';
  end if;
  if not (v_estado = any (p_estados)) then
    return format('No se puede en el estado %s', v_estado);
  end if;
  return null;
end;
$$;

create function public.enmascarar_documento(p_documento text)
returns text
language plpgsql
immutable
set search_path = ''
as $$
declare
  d text := regexp_replace(coalesce(p_documento, ''), '[^0-9]', '', 'g');
begin
  if d = '' then
    return nullif(btrim(p_documento), '');
  end if;
  if length(d) < 4 then
    return repeat('•', length(d));
  end if;
  return left(d, 1) || repeat('•', length(d) - 3) || right(d, 2);
end;
$$;
comment on function public.enmascarar_documento(text) is 'DNI o RUC enmascarado: 45879621 → 4•••••21 (PLN-RN-052). El número completo no se guarda.';

-- ---------------------------------------------------------------------------
-- 2. Bitácora inmutable (PLN-RN-063)
-- ---------------------------------------------------------------------------
create function public.bitacora_inmutable()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  raise exception 'La bitácora no se edita ni se borra (PLN-RN-063)' using errcode = '42501';
end;
$$;

create trigger bitacora_sin_cambios
before update or delete on public.bitacora
for each row execute function public.bitacora_inmutable();

create trigger bitacora_sin_truncate
before truncate on public.bitacora
for each statement execute function public.bitacora_inmutable();

-- ---------------------------------------------------------------------------
-- 3. Trigger de meses_importados: cuadre, dato estimado y fuera del periodo (RN-021…023, RN-026)
-- ---------------------------------------------------------------------------
create function public.revisar_mes_importado()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_desde text;
  v_hasta text;
  v_tolerancia numeric := coalesce(public._param('tolerancia_cuadre'), 1);
begin
  select e.periodo_desde, e.periodo_hasta into v_desde, v_hasta
  from public.expedientes e where e.id = new.expediente_id;

  new.fuente_tipo := case when btrim(coalesce(new.fuente, '')) ilike 'estimado%' then 'estimado' else 'documentado' end;
  if new.valores_archivo is null then
    new.valores_archivo := jsonb_build_object(
      'ventas', new.ventas, 'costo_ventas', new.costo_ventas, 'gastos_negocio', new.gastos_negocio,
      'un_archivo', new.un_archivo, 'saldo_disponible', new.saldo_disponible, 'fuente', new.fuente);
  end if;

  new.alerta := case
    when new.un_archivo is not null
         and abs(new.ventas - new.costo_ventas - new.gastos_negocio - new.un_archivo) > v_tolerancia then 'no_cuadra'
    when new.fuente_tipo = 'estimado' and new.origen = 'importado' then 'estimado'
    when (v_desde is not null and new.mes < v_desde) or (v_hasta is not null and new.mes > v_hasta) then 'fuera_de_periodo'
    else null
  end;

  if new.alerta is null then
    new.estado := 'validado';
    if new.origen = 'manual' then
      new.validado_por := coalesce(new.validado_por, (select auth.uid()));
      new.validado_en := coalesce(new.validado_en, now());
    end if;
  else
    new.estado := 'pendiente';
    new.validado_por := null;
    new.validado_en := null;
  end if;
  return new;
end;
$$;

create trigger meses_importados_revisar
before insert on public.meses_importados
for each row execute function public.revisar_mes_importado();

-- ---------------------------------------------------------------------------
-- 4. Vista de la serie mensual con los nombres de la API (07 §2.1). RLS del que consulta.
-- ---------------------------------------------------------------------------
create view public.v_historico_mensual
with (security_invoker = true)
as
select
  m.expediente_id,
  m.mes,
  m.ventas,
  m.costo_ventas as compras,
  m.gastos_negocio as fijos,
  m.un_calculada as un,
  case when m.fuente_tipo = 'estimado'
       then coalesce((select p.valor from public.parametros p where p.clave = 'confianza_estimado'), 0.7)
       else 1 end as confianza,
  m.saldo_disponible
from public.meses_importados m
join public.expedientes e on e.id = m.expediente_id
where m.estado = 'validado'
  and (e.periodo_desde is null or m.mes >= e.periodo_desde)
  and (e.periodo_hasta is null or m.mes <= e.periodo_hasta);
comment on view public.v_historico_mensual is 'historico_mensual de la API, tal cual (P-3). saldo_disponible no viaja (PLN-PA-064).';

-- ---------------------------------------------------------------------------
-- 5. RLS: cada sesión ve solo lo suyo (PLN-PA-080). Sin políticas de escritura: todo por RPC.
-- ---------------------------------------------------------------------------
create policy perfiles_propio on public.perfiles for select to authenticated
  using (id = (select auth.uid()));

create policy parametros_lectura on public.parametros for select to authenticated using (true);
create policy distritos_lectura on public.catalogo_distritos for select to authenticated using (true);
create policy ciiu_lectura on public.catalogo_ciiu for select to authenticated using (true);
create policy factores_lectura on public.factores_capacidad for select to authenticated using (true);

create policy expedientes_propios on public.expedientes for select to authenticated
  using (asesor_id = (select auth.uid()));

create function public.es_mi_expediente(p_expediente uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.expedientes e where e.id = p_expediente and e.asesor_id = (select auth.uid()));
$$;

create policy referencias_propias on public.referencias for select to authenticated using (public.es_mi_expediente(expediente_id));
create policy archivos_propios on public.archivos_importados for select to authenticated using (public.es_mi_expediente(expediente_id));
create policy meses_propios on public.meses_importados for select to authenticated using (public.es_mi_expediente(expediente_id));
create policy turnos_propios on public.entrevista_turnos for select to authenticated using (public.es_mi_expediente(expediente_id));
create policy entrevistas_propias on public.entrevistas for select to authenticated using (public.es_mi_expediente(expediente_id));
create policy alertas_propias on public.alertas for select to authenticated using (public.es_mi_expediente(expediente_id));
create policy proyecciones_propias on public.proyecciones for select to authenticated using (public.es_mi_expediente(expediente_id));
create policy cronogramas_propios on public.cronogramas for select to authenticated using (public.es_mi_expediente(expediente_id));
create policy reportes_propios on public.reportes for select to authenticated using (public.es_mi_expediente(expediente_id));
create policy decisiones_propias on public.decisiones for select to authenticated using (public.es_mi_expediente(expediente_id));
create policy bitacora_propia on public.bitacora for select to authenticated using (public.es_mi_expediente(expediente_id));

-- La web nunca entra como anon: sin sesión no lee nada.
revoke all on all tables in schema public from anon;
revoke insert, update, delete, truncate on all tables in schema public from authenticated;
grant select on public.v_historico_mensual to authenticated;

-- Storage: cada sesión sube (como Asesor, en en_captura) y lee solo en la carpeta de sus expedientes; nadie borra (PLN-PA-078).
create policy archivos_subir on storage.objects for insert to authenticated
  with check (
    bucket_id = 'archivos'
    and public.rol_actual() = 'asesor'
    and exists (
      select 1 from public.expedientes e
      where e.id::text = (storage.foldername(name))[1]
        and e.asesor_id = (select auth.uid())
        and e.estado = 'en_captura'
    )
  );

create policy archivos_leer on storage.objects for select to authenticated
  using (
    bucket_id = 'archivos'
    and exists (
      select 1 from public.expedientes e
      where e.id::text = (storage.foldername(name))[1]
        and e.asesor_id = (select auth.uid())
    )
  );

-- ---------------------------------------------------------------------------
-- 6. Perfil y demo sin login (PLN-PA-080, 07 §4.4)
-- ---------------------------------------------------------------------------
create function public.rpc_cambiar_perfil(p_rol text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_nombre text;
begin
  if (select auth.uid()) is null then
    return public._resp(0, 'Sesión no válida');
  end if;
  v_nombre := case p_rol
    when 'asesor' then 'Asesor Demo · Agencia Trujillo Centro'
    when 'riesgos' then 'Analista de Riesgos Demo'
    when 'comite' then 'Comité de Créditos Demo'
  end;
  if v_nombre is null then
    return public._resp(0, 'Perfil no válido: usa asesor, riesgos o comite');
  end if;
  update public.perfiles set rol = p_rol, nombre = v_nombre where id = (select auth.uid());
  if not found then
    return public._resp(0, 'Primero prepara la demo');
  end if;
  return public._resp(1, 'Perfil cambiado', jsonb_build_object('rol', p_rol, 'nombre', v_nombre));
end;
$$;

create function public._copiar_plantilla(p_clave text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_datos jsonb;
  v_exp jsonb;
  v_id uuid;
  v_uid uuid := (select auth.uid());
  v_proy uuid;
  v_codigo text;
begin
  select datos into v_datos from public.plantillas_demo where clave = p_clave;
  if v_datos is null then
    return null;
  end if;
  v_exp := v_datos -> 'expediente';
  v_codigo := 'EXP-' || coalesce(left(v_exp ->> 'fecha_desembolso', 4), to_char(current_date, 'YYYY'))
              || '-' || lpad(nextval('public.expedientes_codigo_seq')::text, 4, '0');

  insert into public.expedientes (
    codigo, estado, asesor_id, cliente_nombres, cliente_documento, cliente_edad, estado_civil,
    negocio_nombre, actividad, ciiu, distrito, provincia, antiguedad_anios, tiempo_sector_anios, regimen, trabajadores,
    tipo_operacion, producto, monto, plazo_meses, destino, fecha_desembolso, periodo_desde, periodo_hasta, caso_demo,
    meses_sin_pago, factor_capacidad, factor_sugerido, factor_version, voluntad_pago, voluntad_comentario)
  values (
    v_codigo, 'en_captura', v_uid, v_exp ->> 'cliente_nombres', v_exp ->> 'cliente_documento',
    (v_exp ->> 'cliente_edad')::smallint, v_exp ->> 'estado_civil',
    v_exp ->> 'negocio_nombre', v_exp ->> 'actividad', v_exp ->> 'ciiu', v_exp ->> 'distrito', v_exp ->> 'provincia',
    (v_exp ->> 'antiguedad_anios')::numeric, (v_exp ->> 'tiempo_sector_anios')::numeric, v_exp ->> 'regimen',
    (v_exp ->> 'trabajadores')::smallint, v_exp ->> 'tipo_operacion', v_exp ->> 'producto',
    (v_exp ->> 'monto')::numeric, (v_exp ->> 'plazo_meses')::int, v_exp ->> 'destino',
    (v_exp ->> 'fecha_desembolso')::date, v_exp ->> 'periodo_desde', v_exp ->> 'periodo_hasta', v_exp ->> 'caso_demo',
    coalesce((v_exp ->> 'meses_sin_pago')::smallint, 0), (v_exp ->> 'factor_capacidad')::numeric,
    (v_exp ->> 'factor_sugerido')::numeric, v_exp ->> 'factor_version', 'pendiente', v_exp ->> 'voluntad_comentario')
  returning id into v_id;
  perform public._bitacora(v_id, 'expediente_creado', jsonb_build_object('codigo', v_codigo, 'plantilla', p_clave));

  insert into public.referencias (expediente_id, fuente, resultado, comentario, registrado_por)
  select v_id, r ->> 'fuente', r ->> 'resultado', r ->> 'comentario', v_uid
  from jsonb_array_elements(coalesce(v_datos -> 'referencias', '[]'::jsonb)) r;

  update public.expedientes set voluntad_pago = coalesce(v_exp ->> 'voluntad_pago', 'pendiente') where id = v_id;
  perform public._bitacora(v_id, 'voluntad_evaluada', jsonb_build_object('resultado', v_exp ->> 'voluntad_pago'));

  insert into public.meses_importados (expediente_id, mes, ventas, costo_ventas, gastos_negocio, un_archivo,
                                       saldo_disponible, fuente, observacion, origen)
  select v_id, m ->> 'mes', (m ->> 'ventas')::numeric, (m ->> 'costo_ventas')::numeric, (m ->> 'gastos_negocio')::numeric,
         (m ->> 'un_archivo')::numeric, (m ->> 'saldo_disponible')::numeric, m ->> 'fuente', m ->> 'observacion', 'importado'
  from jsonb_array_elements(coalesce(v_datos -> 'meses', '[]'::jsonb)) m;
  perform public._bitacora(v_id, 'archivo_importado', jsonb_build_object('meses', jsonb_array_length(coalesce(v_datos -> 'meses', '[]'::jsonb))));

  if v_datos ? 'entrevista' then
    update public.expedientes set estado = 'validado' where id = v_id;
    insert into public.entrevistas (expediente_id, consolidado, origen)
    values (v_id, v_datos -> 'entrevista' -> 'consolidado', coalesce(v_datos -> 'entrevista' ->> 'origen', 'ia'));
    update public.expedientes set estado = 'entrevistado' where id = v_id;
    perform public._bitacora(v_id, 'entrevista_terminada', '{}'::jsonb);
  end if;

  if v_datos ? 'proyeccion' then
    insert into public.proyecciones (expediente_id, version, entrada, salida, creado_por)
    values (v_id, 1, v_datos -> 'proyeccion' -> 'entrada', v_datos -> 'proyeccion' -> 'salida', v_uid)
    returning id into v_proy;
    update public.expedientes set estado = 'proyectado' where id = v_id;
    perform public._bitacora(v_id, 'proyeccion_generada', jsonb_build_object('version', 1));
  end if;
  return v_id;
end;
$$;

create function public.rpc_preparar_demo()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_nuevo boolean := false;
  v_rol text;
begin
  if v_uid is null then
    return public._resp(0, 'Sesión no válida');
  end if;
  insert into public.perfiles (id, nombre, rol)
  values (v_uid, 'Asesor Demo · Agencia Trujillo Centro', 'asesor')
  on conflict (id) do nothing;
  v_nuevo := found;
  if v_nuevo then
    perform public._copiar_plantilla('calzado-30000-12');
  end if;
  select rol into v_rol from public.perfiles where id = v_uid;
  return public._resp(1, case when v_nuevo then 'Demo preparada' else 'Demo lista' end,
                      jsonb_build_object('nuevo', v_nuevo, 'rol', v_rol));
end;
$$;

-- ---------------------------------------------------------------------------
-- 7. Registro, voluntad de pago y descarte (RN-052, RN-060, RN-070…073)
-- ---------------------------------------------------------------------------
create function public.rpc_crear_expediente(p_datos jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
  v_codigo text;
  v_anio numeric := coalesce(public._param('anio_evaluado'), 2026);
  v_desembolso date := coalesce((p_datos ->> 'fecha_desembolso')::date, make_date(v_anio::int + 1, 1, 15));
begin
  if (select auth.uid()) is null then
    return public._resp(0, 'Sesión no válida');
  end if;
  if public.rol_actual() is distinct from 'asesor' then
    return public._resp(0, 'Solo el perfil Asesor crea expedientes');
  end if;
  if nullif(btrim(p_datos ->> 'cliente_nombres'), '') is null then
    return public._resp(0, 'Escribe los nombres del cliente');
  end if;
  v_codigo := 'EXP-' || to_char(v_desembolso, 'YYYY') || '-' || lpad(nextval('public.expedientes_codigo_seq')::text, 4, '0');
  begin
    insert into public.expedientes (
      codigo, asesor_id, cliente_nombres, cliente_documento, cliente_edad, estado_civil,
      negocio_nombre, actividad, ciiu, distrito, provincia, antiguedad_anios, tiempo_sector_anios, regimen, trabajadores,
      tipo_operacion, producto, monto, plazo_meses, destino, fecha_desembolso, periodo_desde, periodo_hasta, caso_demo)
    values (
      v_codigo, (select auth.uid()), btrim(p_datos ->> 'cliente_nombres'),
      public.enmascarar_documento(p_datos ->> 'cliente_documento'),
      nullif(p_datos ->> 'cliente_edad', '')::smallint, nullif(p_datos ->> 'estado_civil', ''),
      nullif(btrim(p_datos ->> 'negocio_nombre'), ''), nullif(btrim(p_datos ->> 'actividad'), ''),
      nullif(p_datos ->> 'ciiu', ''), nullif(p_datos ->> 'distrito', ''),
      (select d.provincia from public.catalogo_distritos d where d.distrito = p_datos ->> 'distrito'),
      nullif(p_datos ->> 'antiguedad_anios', '')::numeric, nullif(p_datos ->> 'tiempo_sector_anios', '')::numeric,
      nullif(p_datos ->> 'regimen', ''), nullif(p_datos ->> 'trabajadores', '')::smallint,
      nullif(p_datos ->> 'tipo_operacion', ''), nullif(btrim(p_datos ->> 'producto'), ''),
      (p_datos ->> 'monto')::numeric, (p_datos ->> 'plazo_meses')::int, nullif(btrim(p_datos ->> 'destino'), ''),
      v_desembolso, coalesce(p_datos ->> 'periodo_desde', v_anio::int || '-01'),
      coalesce(p_datos ->> 'periodo_hasta', v_anio::int || '-12'), nullif(p_datos ->> 'caso_demo', ''))
    returning id into v_id;
  exception
    when check_violation then
      return public._resp(0, 'Datos fuera de regla: revisa monto (> 0), plazo (6, 9, 12, 18 o 24) y los demás campos');
    when foreign_key_violation then
      return public._resp(0, 'Distrito o CIIU fuera del catálogo');
    when invalid_text_representation or numeric_value_out_of_range or not_null_violation then
      return public._resp(0, 'Faltan datos o tienen un formato inválido (monto y plazo son obligatorios)');
  end;
  perform public._bitacora(v_id, 'expediente_creado', jsonb_build_object('codigo', v_codigo));
  return public._resp(1, 'Expediente creado', jsonb_build_object('id', v_id, 'codigo', v_codigo));
end;
$$;

create function public.rpc_actualizar_expediente(p_expediente uuid, p_datos jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_error text := public._verificar_asesor(p_expediente, array['en_captura']);
begin
  if v_error is not null then
    return public._resp(0, v_error);
  end if;
  begin
    update public.expedientes set
      cliente_nombres = coalesce(nullif(btrim(p_datos ->> 'cliente_nombres'), ''), cliente_nombres),
      cliente_documento = case when p_datos ? 'cliente_documento' and (p_datos ->> 'cliente_documento') !~ '•'
                               then public.enmascarar_documento(p_datos ->> 'cliente_documento') else cliente_documento end,
      cliente_edad = nullif(p_datos ->> 'cliente_edad', '')::smallint,
      estado_civil = nullif(p_datos ->> 'estado_civil', ''),
      negocio_nombre = nullif(btrim(p_datos ->> 'negocio_nombre'), ''),
      actividad = nullif(btrim(p_datos ->> 'actividad'), ''),
      ciiu = nullif(p_datos ->> 'ciiu', ''),
      distrito = nullif(p_datos ->> 'distrito', ''),
      provincia = (select d.provincia from public.catalogo_distritos d where d.distrito = p_datos ->> 'distrito'),
      antiguedad_anios = nullif(p_datos ->> 'antiguedad_anios', '')::numeric,
      tiempo_sector_anios = nullif(p_datos ->> 'tiempo_sector_anios', '')::numeric,
      regimen = nullif(p_datos ->> 'regimen', ''),
      trabajadores = nullif(p_datos ->> 'trabajadores', '')::smallint,
      tipo_operacion = nullif(p_datos ->> 'tipo_operacion', ''),
      producto = nullif(btrim(p_datos ->> 'producto'), ''),
      monto = (p_datos ->> 'monto')::numeric,
      plazo_meses = (p_datos ->> 'plazo_meses')::int,
      destino = nullif(btrim(p_datos ->> 'destino'), '')
    where id = p_expediente;
  exception
    when check_violation then
      return public._resp(0, 'Datos fuera de regla: revisa monto (> 0), plazo (6, 9, 12, 18 o 24) y los demás campos');
    when foreign_key_violation then
      return public._resp(0, 'Distrito o CIIU fuera del catálogo');
    when invalid_text_representation or numeric_value_out_of_range or not_null_violation then
      return public._resp(0, 'Faltan datos o tienen un formato inválido (monto y plazo son obligatorios)');
  end;
  return public._resp(1, 'Cambios guardados', jsonb_build_object('id', p_expediente));
end;
$$;

create function public.rpc_registrar_referencia(p_expediente uuid, p_fuente text, p_resultado text, p_comentario text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_error text := public._verificar_asesor(p_expediente, array['en_captura']);
  v_id uuid;
begin
  if v_error is not null then
    return public._resp(0, v_error);
  end if;
  if nullif(btrim(p_comentario), '') is null then
    return public._resp(0, 'El comentario de la referencia es obligatorio');
  end if;
  begin
    insert into public.referencias (expediente_id, fuente, resultado, comentario, registrado_por)
    values (p_expediente, p_fuente, p_resultado, btrim(p_comentario), (select auth.uid()))
    returning id into v_id;
  exception when check_violation then
    return public._resp(0, 'Fuente o resultado de la referencia no válidos');
  end;
  perform public._bitacora(p_expediente, 'referencia_registrada', jsonb_build_object('fuente', p_fuente, 'resultado', p_resultado));
  return public._resp(1, 'Referencia registrada', jsonb_build_object('id', v_id));
end;
$$;

create function public.rpc_evaluar_voluntad(p_expediente uuid, p_resultado text, p_comentario text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_error text := public._verificar_asesor(p_expediente, array['en_captura']);
  v_refs int;
  v_min int := coalesce(public._param('referencias_minimas'), 2)::int;
begin
  if v_error is not null then
    return public._resp(0, v_error);
  end if;
  if p_resultado not in ('positiva', 'observada', 'negativa') then
    return public._resp(0, 'Resultado no válido: positiva, observada o negativa');
  end if;
  select count(*) into v_refs from public.referencias where expediente_id = p_expediente;
  if p_resultado = 'positiva' and v_refs < v_min then
    return public._resp(0, format('Se necesitan al menos %s referencias', v_min));
  end if;
  begin
    update public.expedientes
    set voluntad_pago = p_resultado, voluntad_comentario = nullif(btrim(p_comentario), '')
    where id = p_expediente;
  exception when check_violation then
    return public._resp(0, 'El comentario no puede llevar DNI ni teléfonos');
  end;
  perform public._bitacora(p_expediente, 'voluntad_evaluada', jsonb_build_object('resultado', p_resultado, 'referencias', v_refs));
  return public._resp(1, 'Voluntad de pago guardada');
end;
$$;

create function public.rpc_descartar(p_expediente uuid, p_motivo text, p_comentario text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_error text := public._verificar_asesor(p_expediente,
    array['en_captura', 'validado', 'entrevistado', 'proyectado', 'optimizado', 'observado']);
begin
  if v_error is not null then
    return public._resp(0, v_error);
  end if;
  if p_motivo is null or nullif(btrim(p_comentario), '') is null then
    return public._resp(0, 'El motivo y el comentario son obligatorios');
  end if;
  begin
    update public.expedientes
    set estado = 'descartado', motivo_descarte = p_motivo, comentario_descarte = btrim(p_comentario)
    where id = p_expediente;
  exception when check_violation then
    return public._resp(0, 'Motivo de descarte no válido');
  end;
  perform public._bitacora(p_expediente, 'expediente_descartado', jsonb_build_object('motivo', p_motivo));
  return public._resp(1, 'Expediente descartado');
end;
$$;

-- ---------------------------------------------------------------------------
-- 8. Datos del negocio y validación (RN-020…026)
-- ---------------------------------------------------------------------------
create function public.rpc_registrar_archivo(p_expediente uuid, p_nombre text, p_ruta text, p_mime text,
                                             p_filas_leidas int, p_filas_rechazadas int, p_errores jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_error text := public._verificar_asesor(p_expediente, array['en_captura']);
  v_id uuid;
begin
  if v_error is not null then
    return public._resp(0, v_error);
  end if;
  if split_part(p_ruta, '/', 1) <> p_expediente::text then
    return public._resp(0, 'La ruta del archivo no es la del expediente');
  end if;
  begin
    insert into public.archivos_importados (expediente_id, nombre, ruta_storage, mime, filas_leidas, filas_rechazadas, errores, subido_por)
    values (p_expediente, p_nombre, p_ruta, p_mime, coalesce(p_filas_leidas, 0), coalesce(p_filas_rechazadas, 0),
            coalesce(p_errores, '[]'::jsonb), (select auth.uid()))
    returning id into v_id;
  exception when check_violation then
    return public._resp(0, 'Solo se aceptan archivos .xlsx o .csv');
  end;
  return public._resp(1, 'Archivo registrado', jsonb_build_object('id', v_id));
end;
$$;

create function public.rpc_importar_meses(p_expediente uuid, p_archivo_id uuid, p_filas jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_error text := public._verificar_asesor(p_expediente, array['en_captura']);
  v_origen text := case when p_archivo_id is null then 'manual' else 'importado' end;
  f jsonb;
  v_importados int := 0;
  v_omitidos int := 0;
  v_pendientes int;
begin
  if v_error is not null then
    return public._resp(0, v_error);
  end if;
  if jsonb_typeof(p_filas) is distinct from 'array' or jsonb_array_length(p_filas) = 0 then
    return public._resp(0, 'No hay filas para importar');
  end if;
  if p_archivo_id is not null and not exists (
    select 1 from public.archivos_importados a where a.id = p_archivo_id and a.expediente_id = p_expediente) then
    return public._resp(0, 'Archivo no encontrado');
  end if;

  -- Un archivo nuevo reemplaza los meses importados que el asesor aún no validó (RN-026)
  if v_origen = 'importado' then
    delete from public.meses_importados where expediente_id = p_expediente and origen = 'importado' and validado_por is null;
  end if;

  for f in select * from jsonb_array_elements(p_filas) loop
    -- La carga manual reescribe sus propios meses; nunca pisa uno validado o corregido por el asesor desde un archivo
    delete from public.meses_importados m
    where m.expediente_id = p_expediente and m.mes = f ->> 'mes'
      and (m.validado_por is null or (v_origen = 'manual' and m.origen = 'manual'));
    if exists (select 1 from public.meses_importados m where m.expediente_id = p_expediente and m.mes = f ->> 'mes') then
      v_omitidos := v_omitidos + 1;
      continue;
    end if;
    begin
      insert into public.meses_importados (expediente_id, archivo_id, mes, ventas, costo_ventas, gastos_negocio, un_archivo,
                                           saldo_disponible, fuente, observacion, origen)
      values (p_expediente, p_archivo_id, f ->> 'mes', (f ->> 'ventas')::numeric, (f ->> 'costo_ventas')::numeric,
              (f ->> 'gastos_negocio')::numeric, nullif(f ->> 'un_archivo', '')::numeric,
              nullif(f ->> 'saldo_disponible', '')::numeric, nullif(btrim(f ->> 'fuente'), ''),
              nullif(btrim(f ->> 'observacion'), ''), v_origen);
    exception when check_violation or invalid_text_representation or not_null_violation or numeric_value_out_of_range then
      return public._resp(0, format('Fila del mes %s fuera de regla: revisa el mes (YYYY-MM) y que los montos sean números >= 0', f ->> 'mes'));
    end;
    v_importados := v_importados + 1;
  end loop;

  select count(*) into v_pendientes from public.meses_importados where expediente_id = p_expediente and estado = 'pendiente';
  perform public._bitacora(p_expediente, 'archivo_importado',
    jsonb_build_object('archivo_id', p_archivo_id, 'origen', v_origen, 'importados', v_importados,
                       'omitidos', v_omitidos, 'pendientes', v_pendientes));
  return public._resp(1, format('%s meses importados · %s requieren revisión', v_importados, v_pendientes),
    jsonb_build_object('importados', v_importados, 'pendientes', v_pendientes, 'omitidos', v_omitidos));
end;
$$;

create function public.rpc_validar_mes(p_mes_id uuid, p_accion text, p_ventas numeric default null,
                                       p_costo_ventas numeric default null, p_gastos_negocio numeric default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_exp uuid;
  v_estado text;
  v_mes text;
  v_error text;
  v_evento text;
begin
  select m.expediente_id, m.mes into v_exp, v_mes from public.meses_importados m where m.id = p_mes_id;
  if v_exp is null then
    return public._resp(0, 'Mes no encontrado');
  end if;
  v_error := public._verificar_asesor(v_exp,
    array['en_captura', 'validado', 'entrevistado', 'proyectado', 'optimizado', 'observado']);
  if v_error is not null then
    return public._resp(0, v_error);
  end if;
  select estado into v_estado from public.expedientes where id = v_exp;
  if v_estado <> 'en_captura' and p_accion = 'confirmar' then
    return public._resp(0, 'Después de validar, solo se puede corregir o excluir un mes');
  end if;

  begin
    if p_accion = 'confirmar' then
      update public.meses_importados set estado = 'validado', validado_por = (select auth.uid()), validado_en = now()
      where id = p_mes_id;
      v_evento := 'mes_validado';
    elsif p_accion = 'corregir' then
      if p_ventas is null or p_costo_ventas is null or p_gastos_negocio is null then
        return public._resp(0, 'Escribe ventas, costo de ventas y gastos del negocio');
      end if;
      update public.meses_importados
      set ventas = p_ventas, costo_ventas = p_costo_ventas, gastos_negocio = p_gastos_negocio,
          estado = 'validado', validado_por = (select auth.uid()), validado_en = now()
      where id = p_mes_id;
      v_evento := 'mes_corregido';
    elsif p_accion = 'excluir' then
      update public.meses_importados set estado = 'excluido', validado_por = (select auth.uid()), validado_en = now()
      where id = p_mes_id;
      v_evento := 'mes_excluido';
    else
      return public._resp(0, 'Acción no válida: confirmar, corregir o excluir');
    end if;
  exception when check_violation then
    return public._resp(0, 'Los montos deben ser números >= 0');
  end;
  perform public._bitacora(v_exp, v_evento, jsonb_build_object('mes', v_mes, 'ventas', p_ventas,
    'costo_ventas', p_costo_ventas, 'gastos_negocio', p_gastos_negocio));

  -- Corregir después de validar devuelve el expediente a validado (RN-065)
  if v_estado <> 'en_captura' and v_estado <> 'validado' then
    update public.expedientes set estado = 'validado' where id = v_exp;
    perform public._bitacora(v_exp, 'estado_retrocedido', jsonb_build_object('desde', v_estado, 'hacia', 'validado', 'motivo', 'mes ' || v_mes));
  end if;
  return public._resp(1, case v_evento when 'mes_validado' then 'Mes validado' when 'mes_corregido' then 'Mes corregido' else 'Mes excluido' end,
                      jsonb_build_object('retrocedido', v_estado not in ('en_captura', 'validado')));
end;
$$;

-- ---------------------------------------------------------------------------
-- 9. Entrevista (RN-030, RN-031)
-- ---------------------------------------------------------------------------
create function public.rpc_guardar_turno(p_expediente uuid, p_orden int, p_pregunta_id text, p_pregunta text,
                                         p_respuesta text, p_dato jsonb, p_actualizada jsonb, p_alertas jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_error text := public._verificar_asesor(p_expediente, array['validado']);
begin
  if v_error is not null then
    return public._resp(0, v_error);
  end if;
  -- Volver a responder desde el turno N borra los turnos siguientes
  delete from public.entrevista_turnos where expediente_id = p_expediente and orden >= p_orden;
  if p_orden = 1 then
    delete from public.alertas where expediente_id = p_expediente and origen = 'entrevista';
  end if;
  begin
    insert into public.entrevista_turnos (expediente_id, orden, pregunta_id, pregunta, respuesta_texto, dato_extraido, entrevista_actualizada)
    values (p_expediente, p_orden, p_pregunta_id, p_pregunta, p_respuesta, p_dato, p_actualizada);
  exception when check_violation then
    return public._resp(0, 'La entrevista tiene como máximo 6 preguntas');
  end;
  insert into public.alertas (expediente_id, origen, detalle)
  select p_expediente, 'entrevista', a #>> '{}'
  from jsonb_array_elements(coalesce(p_alertas, '[]'::jsonb)) a;
  perform public._bitacora(p_expediente, 'entrevista_respondida', jsonb_build_object('orden', p_orden, 'pregunta_id', p_pregunta_id));
  return public._resp(1, 'Turno guardado');
end;
$$;

create function public.rpc_guardar_entrevista(p_expediente uuid, p_consolidado jsonb, p_origen text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_error text := public._verificar_asesor(p_expediente,
    array['validado', 'entrevistado', 'proyectado', 'optimizado', 'observado']);
  v_estado text;
begin
  if v_error is not null then
    return public._resp(0, v_error);
  end if;
  if p_origen not in ('ia', 'manual') or jsonb_typeof(p_consolidado) is distinct from 'object' then
    return public._resp(0, 'Consolidado u origen no válidos');
  end if;
  select estado into v_estado from public.expedientes where id = p_expediente;
  insert into public.entrevistas (expediente_id, consolidado, origen)
  values (p_expediente, p_consolidado, p_origen)
  on conflict (expediente_id) do update set consolidado = excluded.consolidado, origen = excluded.origen, creado_en = now();
  update public.expedientes set estado = 'entrevistado' where id = p_expediente;
  perform public._bitacora(p_expediente, 'entrevista_terminada', jsonb_build_object('origen', p_origen));
  if v_estado not in ('validado', 'entrevistado') then
    perform public._bitacora(p_expediente, 'estado_retrocedido', jsonb_build_object('desde', v_estado, 'hacia', 'entrevistado', 'motivo', 'entrevista corregida'));
  end if;
  return public._resp(1, 'Entrevista guardada');
end;
$$;

-- ---------------------------------------------------------------------------
-- 10. Proyección: meses sin pago y factor (RN-017, RN-018)
-- ---------------------------------------------------------------------------
create function public.rpc_fijar_meses_sin_pago(p_expediente uuid, p_n int)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_error text := public._verificar_asesor(p_expediente, array['entrevistado', 'proyectado', 'optimizado', 'observado']);
  v_anterior int;
begin
  if v_error is not null then
    return public._resp(0, v_error);
  end if;
  if p_n is null or p_n not between 0 and 2 then
    return public._resp(0, 'Meses sin pago: 0, 1 o 2');
  end if;
  select meses_sin_pago into v_anterior from public.expedientes where id = p_expediente;
  update public.expedientes set meses_sin_pago = p_n where id = p_expediente;
  if v_anterior is distinct from p_n then
    perform public._bitacora(p_expediente, 'meses_sin_pago_fijados', jsonb_build_object('anterior', v_anterior, 'nuevo', p_n));
  end if;
  return public._resp(1, 'Meses sin pago guardados');
end;
$$;

create function public.rpc_factor_vigente(p_expediente uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  e record;
  f record;
begin
  select * into e from public.expedientes where id = p_expediente and asesor_id = (select auth.uid());
  if e.id is null then
    return public._resp(0, 'Expediente no encontrado');
  end if;
  select fc.factor, fc.version into f
  from public.factores_capacidad fc
  where fc.ciiu = e.ciiu and fc.producto = e.producto
    and coalesce(e.monto_propuesto, e.monto) >= fc.monto_desde and coalesce(e.monto_propuesto, e.monto) < fc.monto_hasta
    and current_date >= fc.vigente_desde and (fc.vigente_hasta is null or current_date <= fc.vigente_hasta)
  order by fc.vigente_desde desc
  limit 1;
  if f.factor is null then
    return public._resp(0, 'Sin factor configurado para este negocio, producto y monto: pide a Riesgos que lo configure');
  end if;
  return public._resp(1, 'Factor sugerido', jsonb_build_object('factor', f.factor, 'version', f.version));
end;
$$;

create function public.rpc_fijar_factor(p_expediente uuid, p_factor numeric, p_comentario text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_error text := public._verificar_asesor(p_expediente, array['entrevistado', 'proyectado', 'optimizado', 'observado']);
  v_sug jsonb;
  v_anterior numeric;
begin
  if v_error is not null then
    return public._resp(0, v_error);
  end if;
  if p_factor is null or p_factor <= 0 or p_factor >= 1 then
    return public._resp(0, 'El factor debe estar entre 0 y 1 (sin incluirlos)');
  end if;
  v_sug := public.rpc_factor_vigente(p_expediente);
  if (v_sug ->> 'resultado')::int = 0 then
    return v_sug;
  end if;
  if p_factor <> (v_sug ->> 'factor')::numeric and nullif(btrim(p_comentario), '') is null then
    return public._resp(0, 'Si cambias el factor sugerido, el comentario es obligatorio');
  end if;
  select factor_capacidad into v_anterior from public.expedientes where id = p_expediente;
  update public.expedientes
  set factor_capacidad = p_factor, factor_sugerido = (v_sug ->> 'factor')::numeric, factor_version = v_sug ->> 'version',
      factor_comentario = case when p_factor = (v_sug ->> 'factor')::numeric then null else btrim(p_comentario) end
  where id = p_expediente;
  if v_anterior is distinct from p_factor then
    perform public._bitacora(p_expediente, 'factor_ajustado', jsonb_build_object(
      'anterior', v_anterior, 'nuevo', p_factor, 'sugerido', (v_sug ->> 'factor')::numeric,
      'version', v_sug ->> 'version', 'comentario', nullif(btrim(p_comentario), '')));
  end if;
  return public._resp(1, 'Factor guardado', jsonb_build_object('factor', p_factor, 'sugerido', (v_sug ->> 'factor')::numeric, 'version', v_sug ->> 'version'));
end;
$$;

-- ---------------------------------------------------------------------------
-- 11. Cálculos de la API: proyección, cronograma y reporte (RN-064)
-- ---------------------------------------------------------------------------
create function public.rpc_guardar_calculo(p_expediente uuid, p_tipo text, p_entrada jsonb, p_salida jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_error text;
  v_estado text;
  v_version int;
  v_id uuid;
  v_proy uuid;
  v_monto numeric;
  v_plazo int;
  v_factor numeric;
  e record;
begin
  if p_tipo not in ('proyeccion', 'cronograma') then
    return public._resp(0, 'Tipo no válido: proyeccion o cronograma');
  end if;
  v_error := public._verificar_asesor(p_expediente, case p_tipo
    when 'proyeccion' then array['entrevistado', 'proyectado', 'optimizado', 'observado']
    else array['proyectado', 'optimizado', 'observado'] end);
  if v_error is not null then
    return public._resp(0, v_error);
  end if;
  if jsonb_typeof(p_salida) is distinct from 'object' or p_salida ->> 'status' = 'error' then
    return public._resp(0, 'La respuesta de la API no es válida');
  end if;
  select * into e from public.expedientes where id = p_expediente;
  v_estado := e.estado;

  if p_tipo = 'proyeccion' then
    if exists (select 1 from public.meses_importados where expediente_id = p_expediente and estado = 'pendiente') then
      return public._resp(0, 'Hay meses pendientes de revisar');
    end if;
    if e.factor_capacidad is null or (p_entrada ->> 'factor_capacidad')::numeric is distinct from e.factor_capacidad then
      return public._resp(0, 'La proyección debe usar el factor guardado en el expediente');
    end if;
    select coalesce(max(version), 0) + 1 into v_version from public.proyecciones where expediente_id = p_expediente;
    insert into public.proyecciones (expediente_id, version, entrada, salida, creado_por)
    values (p_expediente, v_version, p_entrada, p_salida, (select auth.uid()))
    returning id into v_id;
    delete from public.alertas where expediente_id = p_expediente and origen in ('proyeccion', 'cronograma');
    insert into public.alertas (expediente_id, origen, detalle)
    select p_expediente, 'proyeccion', a #>> '{}' from jsonb_array_elements(coalesce(p_salida -> 'alertas', '[]'::jsonb)) a;
    if v_estado <> 'observado' then
      update public.expedientes set estado = 'proyectado' where id = p_expediente;
    end if;
    perform public._bitacora(p_expediente, 'proyeccion_generada', jsonb_build_object('version', v_version,
      'factor', p_entrada ->> 'factor_capacidad'));
  else
    select id into v_proy from public.proyecciones where expediente_id = p_expediente order by version desc limit 1;
    if v_proy is null then
      return public._resp(0, 'Primero genera la proyección');
    end if;
    v_monto := (p_entrada #>> '{parametros,monto}')::numeric;
    v_plazo := (p_entrada #>> '{parametros,plazo_meses}')::int;
    v_factor := (p_entrada #>> '{parametros,factor_capacidad}')::numeric;
    if v_factor is distinct from e.factor_capacidad then
      return public._resp(0, 'Cambiaste el factor: vuelve a proyectar');
    end if;
    if (p_entrada #>> '{parametros,max_meses_oportunidad_nula}')::int is distinct from e.meses_sin_pago::int then
      return public._resp(0, 'Los meses sin pago no coinciden con el expediente');
    end if;
    select coalesce(max(version), 0) + 1 into v_version from public.cronogramas where expediente_id = p_expediente;
    begin
      insert into public.cronogramas (expediente_id, proyeccion_id, version, monto, plazo_meses, factor, factor_version,
                                      viable, entrada, salida, creado_por)
      values (p_expediente, v_proy, v_version, v_monto, v_plazo, v_factor, e.factor_version,
              coalesce((p_salida ->> 'viable')::boolean, false), p_entrada, p_salida, (select auth.uid()))
      returning id into v_id;
    exception when check_violation or not_null_violation then
      return public._resp(0, 'Monto, plazo o factor del cronograma fuera de regla');
    end;
    -- Lo solicitado no se sobrescribe; lo propuesto es lo del último cronograma (RN-013)
    update public.expedientes
    set monto_propuesto = case when v_monto = monto then null else v_monto end,
        plazo_propuesto = case when v_plazo = plazo_meses then null else v_plazo end,
        estado = case when v_estado = 'observado' then 'observado' else 'optimizado' end
    where id = p_expediente;
    delete from public.alertas where expediente_id = p_expediente and origen = 'cronograma';
    insert into public.alertas (expediente_id, origen, detalle)
    select p_expediente, 'cronograma', a #>> '{}' from jsonb_array_elements(coalesce(p_salida -> 'alertas', '[]'::jsonb)) a;
    perform public._bitacora(p_expediente, 'cronograma_generado', jsonb_build_object('version', v_version,
      'monto', v_monto, 'plazo_meses', v_plazo, 'viable', p_salida -> 'viable'));
  end if;
  return public._resp(1, case p_tipo when 'proyeccion' then 'Proyección guardada' else 'Cronograma guardado' end,
                      jsonb_build_object('id', v_id, 'version', v_version));
end;
$$;

create function public.rpc_guardar_reporte(p_expediente uuid, p_entrada jsonb, p_salida jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_error text := public._verificar_asesor(p_expediente, array['optimizado', 'observado']);
  v_crono uuid;
  v_id uuid;
begin
  if v_error is not null then
    return public._resp(0, v_error);
  end if;
  select id into v_crono from public.cronogramas where expediente_id = p_expediente order by version desc limit 1;
  if v_crono is null then
    return public._resp(0, 'Primero genera el cronograma');
  end if;
  insert into public.reportes (expediente_id, cronograma_id, entrada, salida)
  values (p_expediente, v_crono, p_entrada, p_salida)
  on conflict (cronograma_id) do update set entrada = excluded.entrada, salida = excluded.salida, creado_en = now()
  returning id into v_id;
  perform public._bitacora(p_expediente, 'reporte_generado', jsonb_build_object('cronograma_id', v_crono));
  return public._resp(1, 'Reporte guardado', jsonb_build_object('id', v_id));
end;
$$;

-- ---------------------------------------------------------------------------
-- 12. Estados (RN-060, RN-065, RN-066) y decisiones (RN-061)
-- ---------------------------------------------------------------------------
create function public.rpc_avanzar_estado(p_expediente uuid, p_nuevo text, p_comentario text default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  e record;
  v_error text;
  v_pend int;
  v_val int;
  v_crono record;
  v_obs timestamptz;
begin
  if p_nuevo = 'validado' then
    v_error := public._verificar_asesor(p_expediente, array['en_captura']);
    if v_error is not null then return public._resp(0, v_error); end if;
    select * into e from public.expedientes where id = p_expediente;
    if e.voluntad_pago <> 'positiva' then
      return public._resp(0, 'La voluntad de pago debe ser Positiva para validar');
    end if;
    select count(*) filter (where estado = 'pendiente'), count(*) filter (where estado = 'validado'
             and (e.periodo_desde is null or mes >= e.periodo_desde) and (e.periodo_hasta is null or mes <= e.periodo_hasta))
      into v_pend, v_val
    from public.meses_importados where expediente_id = p_expediente;
    if v_pend > 0 then
      return public._resp(0, format('Quedan %s meses por revisar', v_pend));
    end if;
    if v_val < coalesce(public._param('meses_minimos'), 6) then
      return public._resp(0, format('Se necesitan al menos %s meses validados (hay %s)', coalesce(public._param('meses_minimos'), 6), v_val));
    end if;
    update public.expedientes set estado = 'validado' where id = p_expediente;
    return public._resp(1, 'Datos validados');

  elsif p_nuevo = 'en_riesgos' then
    v_error := public._verificar_asesor(p_expediente, array['optimizado', 'observado']);
    if v_error is not null then return public._resp(0, v_error); end if;
    select * into v_crono from public.cronogramas where expediente_id = p_expediente order by version desc limit 1;
    if v_crono.id is null then
      return public._resp(0, 'Primero genera el cronograma');
    end if;
    select max(creado_en) into v_obs from public.decisiones where expediente_id = p_expediente and decision = 'observa';
    if v_obs is not null and v_crono.creado_en <= v_obs then
      return public._resp(0, 'Genera un cronograma nuevo antes de reenviar');
    end if;
    if not v_crono.viable and nullif(btrim(p_comentario), '') is null then
      return public._resp(0, 'Para reportar un plan no viable, el comentario es obligatorio');
    end if;
    update public.expedientes set estado = 'en_riesgos' where id = p_expediente;
    perform public._bitacora(p_expediente, 'enviado_a_riesgos', jsonb_build_object('cronograma_version', v_crono.version,
      'viable', v_crono.viable, 'comentario', nullif(btrim(p_comentario), '')));
    return public._resp(1, 'Enviado a Riesgos');
  end if;
  return public._resp(0, format('Transición a %s no permitida por esta función', p_nuevo));
end;
$$;

create function public.rpc_retroceder_estado(p_expediente uuid, p_hacia text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_error text := public._verificar_asesor(p_expediente, array['validado', 'entrevistado', 'proyectado', 'optimizado', 'observado']);
  v_estado text;
begin
  if v_error is not null then
    return public._resp(0, v_error);
  end if;
  if p_hacia not in ('validado', 'entrevistado') then
    return public._resp(0, 'Solo se retrocede a validado o entrevistado');
  end if;
  select estado into v_estado from public.expedientes where id = p_expediente;
  if p_hacia = 'entrevistado' and v_estado = 'validado' then
    return public._resp(0, 'Todavía no hay entrevista');
  end if;
  update public.expedientes set estado = p_hacia where id = p_expediente;
  perform public._bitacora(p_expediente, 'estado_retrocedido', jsonb_build_object('desde', v_estado, 'hacia', p_hacia));
  return public._resp(1, 'Datos cambiados: vuelve a proyectar');
end;
$$;

create function public.rpc_registrar_decision(p_expediente uuid, p_decision text, p_comentario text default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_rol text := public.rol_actual();
  v_estado text;
  v_nuevo text;
  v_viable boolean;
begin
  if (select auth.uid()) is null then
    return public._resp(0, 'Sesión no válida');
  end if;
  select estado into v_estado from public.expedientes
  where id = p_expediente and asesor_id = (select auth.uid()) for update;
  if v_estado is null then
    return public._resp(0, 'Expediente no encontrado');
  end if;
  if p_decision = 'observa' and nullif(btrim(p_comentario), '') is null then
    return public._resp(0, 'Para observar, el comentario es obligatorio');
  end if;

  if v_rol = 'riesgos' then
    if v_estado <> 'en_riesgos' then
      return public._resp(0, 'Riesgos solo decide expedientes en revisión de Riesgos');
    end if;
    v_nuevo := case p_decision when 'conforme' then 'en_comite' when 'observa' then 'observado' end;
  elsif v_rol = 'comite' then
    if v_estado <> 'en_comite' then
      return public._resp(0, 'El Comité solo decide expedientes con la conformidad de Riesgos');
    end if;
    if p_decision = 'aprueba' then
      select viable into v_viable from public.cronogramas where expediente_id = p_expediente order by version desc limit 1;
      if not coalesce(v_viable, false) then
        return public._resp(0, 'Un plan no viable no se puede aprobar');
      end if;
    end if;
    v_nuevo := case p_decision when 'aprueba' then 'aprobado' when 'rechaza' then 'rechazado' when 'observa' then 'observado' end;
  else
    return public._resp(0, 'Solo Riesgos o el Comité registran decisiones');
  end if;

  if v_nuevo is null then
    return public._resp(0, 'Decisión no válida para este perfil');
  end if;
  insert into public.decisiones (expediente_id, rol, decision, comentario, usuario_id)
  values (p_expediente, v_rol, p_decision, nullif(btrim(p_comentario), ''), (select auth.uid()));
  update public.expedientes set estado = v_nuevo where id = p_expediente;
  perform public._bitacora(p_expediente, 'decision_registrada', jsonb_build_object('rol', v_rol, 'decision', p_decision,
    'comentario', nullif(btrim(p_comentario), ''), 'estado', v_nuevo));
  return public._resp(1, 'Decisión registrada', jsonb_build_object('estado', v_nuevo));
end;
$$;

-- ---------------------------------------------------------------------------
-- 13. Permisos de ejecución: solo authenticated, y solo las rpc_* (más rol_actual para Storage)
-- ---------------------------------------------------------------------------
revoke execute on all functions in schema public from public, anon, authenticated;

grant execute on function public.rol_actual() to authenticated;
grant execute on function public.rpc_cambiar_perfil(text) to authenticated;
grant execute on function public.rpc_preparar_demo() to authenticated;
grant execute on function public.rpc_crear_expediente(jsonb) to authenticated;
grant execute on function public.rpc_actualizar_expediente(uuid, jsonb) to authenticated;
grant execute on function public.rpc_registrar_referencia(uuid, text, text, text) to authenticated;
grant execute on function public.rpc_evaluar_voluntad(uuid, text, text) to authenticated;
grant execute on function public.rpc_descartar(uuid, text, text) to authenticated;
grant execute on function public.rpc_registrar_archivo(uuid, text, text, text, int, int, jsonb) to authenticated;
grant execute on function public.rpc_importar_meses(uuid, uuid, jsonb) to authenticated;
grant execute on function public.rpc_validar_mes(uuid, text, numeric, numeric, numeric) to authenticated;
grant execute on function public.rpc_guardar_turno(uuid, int, text, text, text, jsonb, jsonb, jsonb) to authenticated;
grant execute on function public.rpc_guardar_entrevista(uuid, jsonb, text) to authenticated;
grant execute on function public.rpc_fijar_meses_sin_pago(uuid, int) to authenticated;
grant execute on function public.rpc_factor_vigente(uuid) to authenticated;
grant execute on function public.rpc_fijar_factor(uuid, numeric, text) to authenticated;
grant execute on function public.rpc_guardar_calculo(uuid, text, jsonb, jsonb) to authenticated;
grant execute on function public.rpc_guardar_reporte(uuid, jsonb, jsonb) to authenticated;
grant execute on function public.rpc_avanzar_estado(uuid, text, text) to authenticated;
grant execute on function public.rpc_retroceder_estado(uuid, text) to authenticated;
grant execute on function public.rpc_registrar_decision(uuid, text, text) to authenticated;
-- es_mi_expediente se usa dentro de las políticas RLS: necesita execute para quien consulta
grant execute on function public.es_mi_expediente(uuid) to authenticated;

-- Las funciones nuevas que se creen después tampoco quedan abiertas por defecto
alter default privileges in schema public revoke execute on functions from public, anon;
