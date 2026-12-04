-- PLN-PA-084 (2026-12-04, pedido de Scott): Paso 7 de la API, POST /agent/plan-comercial (plan comercial en meses
-- de alta y acompañamiento en meses de baja). Se guarda cada respuesta, una por versión de cronograma (regenerar
-- la reemplaza), como el reporte. No cambia el estado del expediente.

create table public.planes_comerciales (
  id uuid primary key default gen_random_uuid(),
  expediente_id uuid not null references public.expedientes (id),
  cronograma_id uuid not null unique references public.cronogramas (id),
  entrada jsonb not null,
  salida jsonb not null,
  creado_en timestamptz not null default now()
);
comment on table public.planes_comerciales is 'Respuesta de /agent/plan-comercial por versión de cronograma (PLN-PA-084).';
create index planes_comerciales_expediente_idx on public.planes_comerciales (expediente_id);

alter table public.planes_comerciales enable row level security;
create policy planes_comerciales_equipo on public.planes_comerciales for select to authenticated
  using (public.es_mi_expediente(expediente_id));
revoke all on public.planes_comerciales from anon;
grant select on public.planes_comerciales to authenticated;

-- Bitácora: nuevo evento
alter table public.bitacora drop constraint bitacora_evento_check;
alter table public.bitacora add constraint bitacora_evento_check check (evento in (
  'expediente_creado', 'archivo_importado', 'mes_validado', 'mes_corregido', 'mes_excluido',
  'entrevista_respondida', 'entrevista_terminada', 'proyeccion_generada', 'cronograma_generado',
  'estado_retrocedido', 'reporte_generado', 'enviado_a_riesgos', 'decision_registrada',
  'referencia_registrada', 'voluntad_evaluada', 'expediente_descartado', 'meses_sin_pago_fijados',
  'factor_ajustado', 'plan_comercial_generado'
));

-- Guarda el plan del último cronograma. Solo el Asesor, con cronograma ya generado.
create function public.rpc_guardar_plan_comercial(p_expediente uuid, p_entrada jsonb, p_salida jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_error text := public._verificar_asesor(p_expediente,
    array['optimizado', 'observado', 'en_riesgos', 'en_comite', 'aprobado']);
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
  insert into public.planes_comerciales (expediente_id, cronograma_id, entrada, salida)
  values (p_expediente, v_crono, p_entrada, p_salida)
  on conflict (cronograma_id) do update set entrada = excluded.entrada, salida = excluded.salida, creado_en = now()
  returning id into v_id;
  perform public._bitacora(p_expediente, 'plan_comercial_generado', jsonb_build_object('cronograma_id', v_crono));
  return public._resp(1, 'Plan comercial guardado', jsonb_build_object('id', v_id));
end;
$$;

revoke execute on function public.rpc_guardar_plan_comercial(uuid, jsonb, jsonb) from public, anon;
grant execute on function public.rpc_guardar_plan_comercial(uuid, jsonb, jsonb) to authenticated;
