-- PLN-T-021, T-022, T-029, T-065, T-067, T-070 · RLS por sesión, RPC, trigger de meses, bitácora y Storage.
-- Simula dos sesiones anónimas (A y B) con request.jwt.claims. Corre en una transacción que se deshace.
begin;
select plan(96);

create temp table ids (k text primary key, v uuid);
grant all on ids to authenticated;
create temp table res (k text primary key, v text);
grant all on res to authenticated;

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000a1', 'sesion.a@prueba.planify'),
  ('00000000-0000-0000-0000-0000000000b2', 'sesion.b@prueba.planify');

-- La bandeja es compartida (PLN-PA-082) y la plantilla se copia una sola vez: para probar la copia, las copias
-- activas que ya existen en dev se descartan dentro de esta transacción (se deshace al final).
update public.expedientes e set estado = 'descartado', motivo_descarte = 'otro', comentario_descarte = 'Prueba pgTAP (se deshace)'
where e.estado <> 'descartado' and exists (
  select 1 from public.bitacora b
  where b.expediente_id = e.id and b.evento = 'expediente_creado' and b.detalle ->> 'plantilla' = 'calzado-30000-12');

-- ---------------------------------------------------------------------------
-- 1. Entrada a la demo (PLN-PA-080)
-- ---------------------------------------------------------------------------
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);
select is(public.rpc_preparar_demo() ->> 'nuevo', 'true', 'preparar la demo crea el perfil y copia la plantilla');
select is((select rol from public.perfiles where id = '00000000-0000-0000-0000-0000000000a1'), 'asesor', 'la sesión nueva entra como Asesor');
select is((select estado from public.expedientes where asesor_id = '00000000-0000-0000-0000-0000000000a1'), 'proyectado', 'el expediente de S/ 30,000 llega en proyectado');
select is((select count(*)::int from public.v_historico_mensual v join public.expedientes e on e.id = v.expediente_id
           where e.asesor_id = '00000000-0000-0000-0000-0000000000a1'), 12, 'la plantilla trae 12 meses validados');
select is(public.rpc_preparar_demo() ->> 'nuevo', 'false', 'preparar otra vez no duplica');
select is((select count(*)::int from public.expedientes where asesor_id = '00000000-0000-0000-0000-0000000000a1'), 1, 'sigue habiendo un solo expediente de demo');
insert into ids select 'plantilla', id from public.expedientes where asesor_id = '00000000-0000-0000-0000-0000000000a1';

-- ---------------------------------------------------------------------------
-- 2. Registro (HU-002)
-- ---------------------------------------------------------------------------
select is(public.rpc_crear_expediente('{"cliente_nombres":"Cliente sintético","cliente_documento":"45879621","estado_civil":"casado","tiempo_sector_anios":10,"negocio_nombre":"Calzados demo","actividad":"Fabricación de calzado","ciiu":"1520","distrito":"El Porvenir","antiguedad_anios":6,"regimen":"RUS","trabajadores":2,"tipo_operacion":"admision","producto":"Capital de trabajo MYPE","monto":15000,"plazo_meses":12}'::jsonb) ->> 'resultado', '1', 'crea el expediente del caso dorado');
insert into ids select 'dorado', id from public.expedientes where asesor_id = '00000000-0000-0000-0000-0000000000a1' and monto = 15000;
select matches((select codigo from public.expedientes where id = (select v from ids where k = 'dorado')), '^EXP-2027-[0-9]{4}$', 'código EXP-2027-NNNN');
select is((select estado from public.expedientes where id = (select v from ids where k = 'dorado')), 'en_captura', 'nace en en_captura');
select is((select cliente_documento from public.expedientes where id = (select v from ids where k = 'dorado')), '4•••••21', 'documento enmascarado');
select is((select provincia from public.expedientes where id = (select v from ids where k = 'dorado')), 'Trujillo', 'provincia del catálogo');
select ok(exists (select 1 from public.bitacora where expediente_id = (select v from ids where k = 'dorado') and evento = 'expediente_creado'), 'bitácora: expediente_creado');
select is(public.rpc_crear_expediente('{"cliente_nombres":"X","monto":0,"plazo_meses":12}'::jsonb) ->> 'resultado', '0', 'monto 0 rechazado');
select is(public.rpc_crear_expediente('{"cliente_nombres":"X","monto":15000,"plazo_meses":7}'::jsonb) ->> 'resultado', '0', 'plazo 7 rechazado');
select is(public.rpc_crear_expediente('{"cliente_nombres":"X","monto":15000,"plazo_meses":12,"distrito":"Lima"}'::jsonb) ->> 'resultado', '0', 'distrito fuera del catálogo rechazado');

-- ---------------------------------------------------------------------------
-- 3. Voluntad de pago (HU-018)
-- ---------------------------------------------------------------------------
select is(public.rpc_registrar_referencia((select v from ids where k = 'dorado'), 'proveedor', 'positiva', 'Paga puntual') ->> 'resultado', '1', 'referencia 1 registrada');
select is(public.rpc_evaluar_voluntad((select v from ids where k = 'dorado'), 'positiva', 'Buen pagador') ->> 'resultado', '0', 'positiva con 1 referencia rechazada');
select is(public.rpc_registrar_referencia((select v from ids where k = 'dorado'), 'vecino', 'positiva', 'Taller hace 6 años') ->> 'resultado', '1', 'referencia 2 registrada');
select is(public.rpc_registrar_referencia((select v from ids where k = 'dorado'), 'inventada', 'positiva', 'x') ->> 'resultado', '0', 'fuente fuera de la lista rechazada');
select is(public.rpc_evaluar_voluntad((select v from ids where k = 'dorado'), 'positiva', 'DNI 45879632') ->> 'resultado', '0', 'comentario con DNI rechazado');
select is(public.rpc_evaluar_voluntad((select v from ids where k = 'dorado'), 'positiva', 'Paga puntual a su proveedor') ->> 'resultado', '1', 'voluntad positiva con 2 referencias');

-- ---------------------------------------------------------------------------
-- 4. Importación y trigger del cuadre (HU-003, HU-004)
-- ---------------------------------------------------------------------------
select is(public.rpc_registrar_archivo((select v from ids where k = 'dorado'), 'otro.xlsx', 'otra-carpeta/x.xlsx',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 13, 0, '[]') ->> 'resultado', '0', 'archivo fuera de la carpeta del expediente rechazado');
insert into ids select 'archivo', (public.rpc_registrar_archivo((select v from ids where k = 'dorado'), 'caso-dorado.xlsx',
  (select v from ids where k = 'dorado')::text || '/a.xlsx', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 13, 0, '[]') ->> 'id')::uuid;
insert into res select 'importar', public.rpc_importar_meses((select v from ids where k = 'dorado'), (select v from ids where k = 'archivo'), '[
  {"mes":"2025-12","ventas":18610,"costo_ventas":11140,"gastos_negocio":2060,"un_archivo":5410,"fuente":"Registro"},
  {"mes":"2026-01","ventas":18310,"costo_ventas":11050,"gastos_negocio":2060,"un_archivo":5200,"saldo_disponible":3800,"fuente":"Registro"},
  {"mes":"2026-02","ventas":200000,"costo_ventas":11940,"gastos_negocio":2060,"un_archivo":6000,"fuente":"Registro"},
  {"mes":"2026-03","ventas":15910,"costo_ventas":9650,"gastos_negocio":2060,"un_archivo":4200,"fuente":"Registro"},
  {"mes":"2026-04","ventas":8720,"costo_ventas":4760,"gastos_negocio":2060,"un_archivo":1900,"fuente":"Registro"},
  {"mes":"2026-05","ventas":10180,"costo_ventas":5820,"gastos_negocio":2060,"un_archivo":2300,"fuente":"Registro"},
  {"mes":"2026-06","ventas":7350,"costo_ventas":3740,"gastos_negocio":2060,"un_archivo":1550,"fuente":"Estimado por entrevista"},
  {"mes":"2026-07","ventas":14840,"costo_ventas":8980,"gastos_negocio":2060,"un_archivo":3800,"fuente":"Registro"},
  {"mes":"2026-08","ventas":7140,"costo_ventas":3580,"gastos_negocio":2060,"un_archivo":1500,"fuente":"Registro"},
  {"mes":"2026-09","ventas":8330,"costo_ventas":4470,"gastos_negocio":2060,"un_archivo":1800,"fuente":"Registro"},
  {"mes":"2026-10","ventas":10530,"costo_ventas":6070,"gastos_negocio":2060,"un_archivo":2400,"fuente":"Registro"},
  {"mes":"2026-11","ventas":14290,"costo_ventas":8630,"gastos_negocio":2060,"un_archivo":3600,"fuente":"Registro"},
  {"mes":"2026-12","ventas":19590,"costo_ventas":11730,"gastos_negocio":2060,"un_archivo":5800,"fuente":"Registro"}
]'::jsonb)::text;
select is((select v::jsonb ->> 'mensaje' from res where k = 'importar'), '13 meses importados · 3 requieren revisión', '13 meses importados · 3 requieren revisión');
select is((select alerta || ' ' || un_calculada::text from public.meses_importados where expediente_id = (select v from ids where k = 'dorado') and mes = '2026-02'), 'no_cuadra 186000.00', 'feb no cuadra y la BD da la diferencia 186,000');
select is((select alerta from public.meses_importados where expediente_id = (select v from ids where k = 'dorado') and mes = '2026-06'), 'estimado', 'jun queda como dato estimado');
select is((select alerta from public.meses_importados where expediente_id = (select v from ids where k = 'dorado') and mes = '2025-12'), 'fuera_de_periodo', '2025-12 queda fuera del periodo');
select is((select saldo_disponible::text from public.meses_importados where expediente_id = (select v from ids where k = 'dorado') and mes = '2026-01'), '3800.00', 'saldo disponible guardado tal cual');
insert into public.meses_importados (expediente_id, mes, ventas, costo_ventas, gastos_negocio, un_archivo)
  values ((select v from ids where k = 'plantilla'), '2025-11', 100000, 500, 100, 900);
select is((select estado || ' ' || alerta from public.meses_importados where expediente_id = (select v from ids where k = 'plantilla') and mes = '2025-11'), 'pendiente no_cuadra', 'insert directo que no cuadra: el trigger lo deja pendiente');
delete from public.meses_importados where expediente_id = (select v from ids where k = 'plantilla') and mes = '2025-11';

-- ---------------------------------------------------------------------------
-- 5. Validación (HU-006)
-- ---------------------------------------------------------------------------
select is(public.rpc_avanzar_estado((select v from ids where k = 'dorado'), 'validado') ->> 'mensaje', 'Quedan 3 meses por revisar', 'no valida con pendientes');
select is(public.rpc_validar_mes((select id from public.meses_importados where expediente_id = (select v from ids where k = 'dorado') and mes = '2026-02'), 'corregir', 20000, 11940, 2060) ->> 'resultado', '1', 'feb corregido a 20,000');
select is((select estado || ' ' || (valores_archivo ->> 'ventas') || ' ' || ventas::text from public.meses_importados where expediente_id = (select v from ids where k = 'dorado') and mes = '2026-02'), 'validado 200000.00 20000.00', 'feb guarda el valor del archivo y el final');
select is(public.rpc_validar_mes((select id from public.meses_importados where expediente_id = (select v from ids where k = 'dorado') and mes = '2026-06'), 'confirmar') ->> 'resultado', '1', 'jun confirmado');
select is(public.rpc_validar_mes((select id from public.meses_importados where expediente_id = (select v from ids where k = 'dorado') and mes = '2025-12'), 'excluir') ->> 'resultado', '1', '2025-12 excluido');
select is(public.rpc_avanzar_estado((select v from ids where k = 'dorado'), 'validado') ->> 'resultado', '1', 'con 0 pendientes pasa a validado');
select is((select count(*)::int from public.v_historico_mensual where expediente_id = (select v from ids where k = 'dorado')), 12, 'la serie mensual tiene 12 meses (sin 2025-12)');
select is((select confianza::text from public.v_historico_mensual where expediente_id = (select v from ids where k = 'dorado') and mes = '2026-06'), '0.7', 'jun viaja con confianza 0.7');
select is((select un::text from public.v_historico_mensual where expediente_id = (select v from ids where k = 'dorado') and mes = '2026-02'), '6000.00', 'feb corregido da utilidad 6,000');

-- ---------------------------------------------------------------------------
-- 6. Entrevista, meses sin pago y factor (HU-007, HU-008)
-- ---------------------------------------------------------------------------
select is(public.rpc_fijar_meses_sin_pago((select v from ids where k = 'dorado'), 1) ->> 'resultado', '0', 'meses sin pago antes de la entrevista rechazado');
select is(public.rpc_guardar_turno((select v from ids where k = 'dorado'), 1, 'estacionalidad', '¿Meses altos?', 'Diciembre a febrero', '{"meses_altos":[12,1,2]}', '{"meses_altos":[12,1,2]}', '["Contradicción de prueba"]') ->> 'resultado', '1', 'turno 1 guardado');
select is((select count(*)::int from public.alertas where expediente_id = (select v from ids where k = 'dorado') and origen = 'entrevista'), 1, 'la alerta del turno queda guardada');
select is(public.rpc_guardar_turno((select v from ids where k = 'dorado'), 7, 'x', 'x', 'x', '{}', '{}', '[]') ->> 'resultado', '0', 'turno 7 rechazado (máximo 6)');
select is(public.rpc_guardar_entrevista((select v from ids where k = 'dorado'), '{"meses_altos":[12,1,2,7]}', 'ia') ->> 'resultado', '1', 'consolidado guardado');
select is((select estado from public.expedientes where id = (select v from ids where k = 'dorado')), 'entrevistado', 'pasa a entrevistado');
select is(public.rpc_fijar_meses_sin_pago((select v from ids where k = 'dorado'), 3) ->> 'resultado', '0', '3 meses sin pago rechazado');
select is(public.rpc_fijar_meses_sin_pago((select v from ids where k = 'dorado'), 2) ->> 'resultado', '1', '2 meses sin pago guardado');
select is(public.rpc_fijar_meses_sin_pago((select v from ids where k = 'dorado'), 0) ->> 'resultado', '1', 'vuelve a 0 meses sin pago');
select is(public.rpc_factor_vigente((select v from ids where k = 'dorado')) ->> 'version', 'F-2026-01', 'factor sugerido de la matriz F-2026-01');
select is(public.rpc_fijar_factor((select v from ids where k = 'dorado'), 1, 'x') ->> 'resultado', '0', 'factor 1 rechazado');
select is(public.rpc_fijar_factor((select v from ids where k = 'dorado'), 0, 'x') ->> 'resultado', '0', 'factor 0 rechazado');
select is(public.rpc_fijar_factor((select v from ids where k = 'dorado'), 0.85, null) ->> 'resultado', '1', 'factor sugerido 0.85 sin comentario');
select is(public.rpc_fijar_factor((select v from ids where k = 'dorado'), 0.80, '') ->> 'resultado', '0', 'cambiar a 0.80 sin comentario rechazado');
select is(public.rpc_fijar_factor((select v from ids where k = 'dorado'), 0.80, 'Campaña más corta') ->> 'resultado', '1', 'cambiar a 0.80 con comentario');
select ok(exists (select 1 from public.bitacora where expediente_id = (select v from ids where k = 'dorado') and evento = 'factor_ajustado'
  and detalle ->> 'anterior' = '0.850' and detalle ->> 'nuevo' = '0.80'), 'bitácora: factor_ajustado 0.85 → 0.80');
select is(public.rpc_guardar_calculo((select v from ids where k = 'dorado'), 'proyeccion', '{"factor_capacidad":0.85}', '{"status":"success"}') ->> 'resultado', '0', 'proyectar con otro factor que el del expediente rechazado');
select is(public.rpc_guardar_calculo((select v from ids where k = 'dorado'), 'proyeccion', '{"factor_capacidad":0.80}', '{"status":"success","alertas":[]}') ->> 'resultado', '1', 'proyección guardada (v1)');
select is((select estado from public.expedientes where id = (select v from ids where k = 'dorado')), 'proyectado', 'pasa a proyectado');

-- ---------------------------------------------------------------------------
-- 7. Cronograma, envío y decisiones (HU-009…013)
-- ---------------------------------------------------------------------------
select is(public.rpc_guardar_calculo((select v from ids where k = 'dorado'), 'cronograma', '{"parametros":{"monto":15000,"plazo_meses":12,"factor_capacidad":0.85,"max_meses_oportunidad_nula":0}}', '{"status":"success","viable":true}') ->> 'mensaje', 'Cambiaste el factor: vuelve a proyectar', 'cronograma con otro factor que el de la proyección rechazado');
select is(public.rpc_guardar_calculo((select v from ids where k = 'dorado'), 'cronograma', '{"parametros":{"monto":15000,"plazo_meses":12,"factor_capacidad":0.80,"max_meses_oportunidad_nula":0}}', '{"status":"success","viable":true,"alertas":[]}') ->> 'resultado', '1', 'cronograma viable guardado (v1)');
select is((select estado from public.expedientes where id = (select v from ids where k = 'dorado')), 'optimizado', 'pasa a optimizado');
select is(public.rpc_guardar_plan_comercial((select v from ids where k = 'dorado'), '{"expediente_id":"x"}', '{"status":"success","plan_mensual":[]}') ->> 'resultado', '1', 'plan comercial guardado (PLN-PA-084)');
select ok(exists (select 1 from public.planes_comerciales p join public.bitacora b on b.expediente_id = p.expediente_id and b.evento = 'plan_comercial_generado' where p.expediente_id = (select v from ids where k = 'dorado')), 'plan comercial: una fila y su evento en la bitácora');
select is(public.rpc_registrar_decision((select v from ids where k = 'dorado'), 'conforme') ->> 'resultado', '0', 'el Asesor no registra decisiones');
select is(public.rpc_avanzar_estado((select v from ids where k = 'dorado'), 'en_riesgos') ->> 'resultado', '1', 'enviado a Riesgos');
select is(public.rpc_validar_mes((select id from public.meses_importados where expediente_id = (select v from ids where k = 'dorado') and mes = '2026-03'), 'corregir', 1, 1, 1) ->> 'resultado', '0', 'en en_riesgos no se corrige un mes');
select is(public.rpc_descartar((select v from ids where k = 'dorado'), 'otro', 'x') ->> 'resultado', '0', 'en en_riesgos no se descarta');
select is(public.rpc_cambiar_perfil('comite') ->> 'resultado', '1', 'Ver como Comité');
select is(public.rpc_registrar_decision((select v from ids where k = 'dorado'), 'aprueba') ->> 'resultado', '0', 'el Comité no decide en en_riesgos');
select is(public.rpc_cambiar_perfil('riesgos') ->> 'resultado', '1', 'Ver como Riesgos');
select is(public.rpc_crear_expediente('{"cliente_nombres":"X","monto":15000,"plazo_meses":12}'::jsonb) ->> 'resultado', '0', 'Riesgos no crea expedientes');
select is(public.rpc_validar_mes((select id from public.meses_importados where expediente_id = (select v from ids where k = 'plantilla') and mes = '2026-03'), 'corregir', 1, 1, 1) ->> 'resultado', '0', 'Riesgos no edita un mes importado');
select is(public.rpc_registrar_decision((select v from ids where k = 'dorado'), 'observa', ' ') ->> 'resultado', '0', 'observar sin comentario rechazado');
select is(public.rpc_registrar_decision((select v from ids where k = 'dorado'), 'conforme') ->> 'resultado', '1', 'Riesgos conforme');
select is(public.rpc_cambiar_perfil('comite') ->> 'resultado', '1', 'Ver como Comité otra vez');
select is(public.rpc_registrar_decision((select v from ids where k = 'dorado'), 'aprueba') ->> 'resultado', '1', 'el Comité aprueba');
select is((select estado from public.expedientes where id = (select v from ids where k = 'dorado')), 'aprobado', 'queda aprobado');

-- Plan no viable (S/ 30,000 a 12): reportar como inviable, el Comité no aprueba, observado vuelve a Riesgos
select is(public.rpc_cambiar_perfil('asesor') ->> 'resultado', '1', 'Ver como Asesor');
select is(public.rpc_guardar_calculo((select v from ids where k = 'plantilla'), 'cronograma', '{"parametros":{"monto":30000,"plazo_meses":12,"factor_capacidad":0.85,"max_meses_oportunidad_nula":0}}', '{"status":"success","viable":false,"alertas":[]}') ->> 'resultado', '1', 'cronograma no viable guardado');
select is(public.rpc_avanzar_estado((select v from ids where k = 'plantilla'), 'en_riesgos') ->> 'resultado', '0', 'no viable sin comentario no se envía');
select is(public.rpc_avanzar_estado((select v from ids where k = 'plantilla'), 'en_riesgos', 'El cliente acepta revisar el monto') ->> 'resultado', '1', 'no viable con comentario se envía');
select lives_ok($q2$ select public.rpc_cambiar_perfil('riesgos'), public.rpc_registrar_decision((select v from ids where k = 'plantilla'), 'conforme'), public.rpc_cambiar_perfil('comite') $q2$, 'Riesgos conforme con el plan no viable');
select is(public.rpc_registrar_decision((select v from ids where k = 'plantilla'), 'aprueba') ->> 'resultado', '0', 'el Comité no aprueba un plan no viable');
select is(public.rpc_registrar_decision((select v from ids where k = 'plantilla'), 'observa', 'Bajar el monto') ->> 'resultado', '1', 'el Comité observa');
select is(public.rpc_cambiar_perfil('asesor') ->> 'resultado', '1', 'Ver como Asesor para corregir');
select is(public.rpc_avanzar_estado((select v from ids where k = 'plantilla'), 'en_riesgos', 'x') ->> 'resultado', '0', 'reenviar sin cronograma nuevo rechazado');
select is(public.rpc_guardar_calculo((select v from ids where k = 'plantilla'), 'cronograma', '{"parametros":{"monto":30000,"plazo_meses":18,"factor_capacidad":0.85,"max_meses_oportunidad_nula":0}}', '{"status":"success","viable":true,"alertas":[]}') ->> 'resultado', '1', 'cronograma nuevo a 18 meses');
select is((select plazo_meses::text || ' → ' || plazo_propuesto::text from public.expedientes where id = (select v from ids where k = 'plantilla')), '12 → 18', 'lo solicitado no se sobrescribe; lo propuesto es 18');
select is(public.rpc_avanzar_estado((select v from ids where k = 'plantilla'), 'en_riesgos') ->> 'resultado', '1', 'el reenvío va a Riesgos');

-- ---------------------------------------------------------------------------
-- 8. RLS, bitácora inmutable y Storage
-- ---------------------------------------------------------------------------
insert into storage.objects (bucket_id, name) values ('archivos', (select v from ids where k = 'dorado')::text || '/a.xlsx');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000b2","role":"authenticated"}', true);
select is(public.rpc_preparar_demo() ->> 'resultado', '1', 'la sesión B entra a la demo');
select is((select count(*)::int from public.expedientes where asesor_id = '00000000-0000-0000-0000-0000000000b2'), 0, 'B no copia otra plantilla: ya hay una activa para el equipo');
set local role authenticated;
insert into res select 'b_exp', count(*)::text from public.expedientes where id in (select v from ids where k in ('plantilla', 'dorado'));
insert into res select 'b_obj', count(*)::text from storage.objects
  where bucket_id = 'archivos' and name = (select v from ids where k = 'dorado')::text || '/a.xlsx';
reset role;
select is((select v from res where k = 'b_exp'), '2', 'otra sesión ve los expedientes del equipo (PLN-PA-082)');
select is((select v from res where k = 'b_obj'), '1', 'otra sesión lee el archivo del expediente del equipo');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);
set local role authenticated;
insert into res select 'a_obj', count(*)::text from storage.objects
  where bucket_id = 'archivos' and name = (select v from ids where k = 'dorado')::text || '/a.xlsx';
reset role;
select is((select v from res where k = 'a_obj'), '1', 'quien lo subió también lo lee');
select throws_ok($q3$ update public.bitacora set evento = 'mes_validado' $q3$, '42501', null, 'la bitácora no se edita');
select throws_ok($q3$ delete from public.bitacora $q3$, '42501', null, 'la bitácora no se borra');
select ok(not has_function_privilege('anon', 'public.rpc_crear_expediente(jsonb)', 'execute'), 'anon no ejecuta las RPC');
select ok(not has_table_privilege('authenticated', 'public.meses_importados', 'update'), 'nadie edita meses directo: solo por RPC');

select * from finish();
rollback;
