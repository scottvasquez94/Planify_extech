-- PLN-T-021 · Permisos de lectura explícitos (este proyecto no expone las tablas nuevas por defecto).
-- Solo lectura para la sesión: lo que ve lo filtra RLS (cada sesión, lo suyo). Escribir es solo por RPC.
grant usage on schema public to authenticated;
grant select on
  public.perfiles, public.parametros, public.catalogo_distritos, public.catalogo_ciiu, public.factores_capacidad,
  public.expedientes, public.referencias, public.archivos_importados, public.meses_importados,
  public.entrevista_turnos, public.entrevistas, public.alertas, public.proyecciones, public.cronogramas,
  public.reportes, public.decisiones, public.bitacora, public.v_historico_mensual
to authenticated;
-- plantillas_demo queda sin permisos: solo la lee rpc_preparar_demo.
revoke all on public.plantillas_demo from anon, authenticated;
