-- PLN-T-020 · Esquema base: tablas, RLS, datos de referencia y CHECK (spec-pack/07 §2.1).
-- Corre dentro de una transacción que se deshace: no deja datos.
begin;
select plan(46);

-- ---------------------------------------------------------------------------
-- 1. Las 17 tablas existen
-- ---------------------------------------------------------------------------
select has_table('public', 'perfiles', 'existe perfiles');
select has_table('public', 'parametros', 'existe parametros');
select has_table('public', 'catalogo_distritos', 'existe catalogo_distritos');
select has_table('public', 'catalogo_ciiu', 'existe catalogo_ciiu');
select has_table('public', 'factores_capacidad', 'existe factores_capacidad');
select has_table('public', 'expedientes', 'existe expedientes');
select has_table('public', 'referencias', 'existe referencias');
select has_table('public', 'archivos_importados', 'existe archivos_importados');
select has_table('public', 'meses_importados', 'existe meses_importados');
select has_table('public', 'entrevista_turnos', 'existe entrevista_turnos');
select has_table('public', 'entrevistas', 'existe entrevistas');
select has_table('public', 'alertas', 'existe alertas');
select has_table('public', 'proyecciones', 'existe proyecciones');
select has_table('public', 'cronogramas', 'existe cronogramas');
select has_table('public', 'reportes', 'existe reportes');
select has_table('public', 'decisiones', 'existe decisiones');
select has_table('public', 'bitacora', 'existe bitacora');

-- ---------------------------------------------------------------------------
-- 2. Seguridad: RLS en todas las tablas y funciones con search_path vacío (PLN-PA-078)
-- ---------------------------------------------------------------------------
select is(
  (select count(*)::int from pg_class c join pg_namespace n on n.oid = c.relnamespace
   where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity),
  0, 'todas las tablas de public tienen RLS activado');

select is(
  (select count(*)::int from pg_proc p join pg_namespace n on n.oid = p.pronamespace
   where n.nspname = 'public' and not coalesce(p.proconfig @> array['search_path=""'], false)),
  0, 'todas las funciones de public fijan search_path vacío');

-- ---------------------------------------------------------------------------
-- 3. Datos de referencia
-- ---------------------------------------------------------------------------
select is((select count(*)::int from public.parametros), 8, '8 parámetros sembrados');
select is((select count(*)::int from public.catalogo_distritos), 9, '9 distritos de la API');
select is((select count(*)::int from public.catalogo_ciiu), 9, '9 CIIU de los casos de prueba (3 de demo + 6 rubros)');
select is(
  (select factor from public.factores_capacidad where ciiu = '1520' and version = 'F-2026-01'),
  0.850::numeric(4, 3), 'calzado · F-2026-01 sugiere 0.85');
select ok(
  (select not public and file_size_limit = 5242880 from storage.buckets where id = 'archivos'),
  'bucket archivos privado y de hasta 5 MB');

-- ---------------------------------------------------------------------------
-- Datos de prueba (se deshacen al final)
-- ---------------------------------------------------------------------------
insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000000a1', 'prueba.asesor@demo.planify');
insert into public.perfiles (id, nombre, rol) values ('00000000-0000-0000-0000-0000000000a1', 'Asesor de prueba', 'asesor');

-- ---------------------------------------------------------------------------
-- 4. Lo válido entra
-- ---------------------------------------------------------------------------
select lives_ok($$
  insert into public.expedientes (codigo, asesor_id, cliente_nombres, cliente_documento, ciiu, distrito, monto, plazo_meses,
                                  factor_capacidad, factor_sugerido, factor_version, voluntad_comentario)
  values ('EXP-2027-9000', '00000000-0000-0000-0000-0000000000a1', 'Cliente sintético', '4587****', '1520', 'El Porvenir',
          15000, 12, 0.85, 0.85, 'F-2026-01', 'Proveedor confirma pagos puntuales')
$$, 'expediente válido del caso dorado');

select lives_ok($$
  insert into public.expedientes (codigo, asesor_id, cliente_nombres, monto, plazo_meses, factor_capacidad, factor_sugerido, factor_comentario)
  values ('EXP-2027-9002', '00000000-0000-0000-0000-0000000000a1', 'Cliente sintético', 15000, 12, 0.80, 0.85, 'Campaña más corta este año')
$$, 'factor editado con comentario');

select lives_ok($$
  insert into public.factores_capacidad (version, ciiu, producto, monto_desde, monto_hasta, factor, vigente_desde)
  values ('F-2026-01', '1520', 'Capital de trabajo MYPE', 50000, 100000, 0.80, '2026-01-01')
$$, 'rango de monto contiguo, sin superposición');

-- ---------------------------------------------------------------------------
-- 5. Lo inválido lo rechaza la base (23514 = CHECK)
-- ---------------------------------------------------------------------------
select throws_ok($$ insert into public.expedientes (codigo, asesor_id, cliente_nombres, monto, plazo_meses, factor_capacidad)
  values ('EXP-2027-9001', '00000000-0000-0000-0000-0000000000a1', 'X', 15000, 12, 1) $$, '23514', null, 'factor 1 rechazado');
select throws_ok($$ insert into public.expedientes (codigo, asesor_id, cliente_nombres, monto, plazo_meses, factor_capacidad)
  values ('EXP-2027-9001', '00000000-0000-0000-0000-0000000000a1', 'X', 15000, 12, 0) $$, '23514', null, 'factor 0 rechazado');
select throws_ok($$ insert into public.expedientes (codigo, asesor_id, cliente_nombres, monto, plazo_meses, factor_capacidad)
  values ('EXP-2027-9001', '00000000-0000-0000-0000-0000000000a1', 'X', 15000, 12, 1.2) $$, '23514', null, 'factor 1.2 rechazado');
select throws_ok($$ insert into public.expedientes (codigo, asesor_id, cliente_nombres, monto, plazo_meses, factor_capacidad, factor_sugerido)
  values ('EXP-2027-9001', '00000000-0000-0000-0000-0000000000a1', 'X', 15000, 12, 0.80, 0.85) $$, '23514', null, 'factor distinto al sugerido sin comentario rechazado');
select throws_ok($$ insert into public.expedientes (codigo, asesor_id, cliente_nombres, monto, plazo_meses, meses_sin_pago)
  values ('EXP-2027-9001', '00000000-0000-0000-0000-0000000000a1', 'X', 15000, 12, 3) $$, '23514', null, '3 meses sin pago rechazado');
select throws_ok($$ insert into public.expedientes (codigo, asesor_id, cliente_nombres, monto, plazo_meses)
  values ('EXP-2027-9001', '00000000-0000-0000-0000-0000000000a1', 'X', 15000, 7) $$, '23514', null, 'plazo de 7 meses rechazado');
select throws_ok($$ insert into public.expedientes (codigo, asesor_id, cliente_nombres, monto, plazo_meses)
  values ('EXP-2027-9001', '00000000-0000-0000-0000-0000000000a1', 'X', 0, 12) $$, '23514', null, 'monto 0 rechazado');
select throws_ok($$ insert into public.expedientes (codigo, asesor_id, cliente_nombres, monto, plazo_meses)
  values ('EXP-27-1', '00000000-0000-0000-0000-0000000000a1', 'X', 15000, 12) $$, '23514', null, 'código con formato inválido rechazado');
select throws_ok($$ insert into public.expedientes (codigo, asesor_id, cliente_nombres, cliente_documento, monto, plazo_meses)
  values ('EXP-2027-9001', '00000000-0000-0000-0000-0000000000a1', 'X', '45879632', 15000, 12) $$, '23514', null, 'DNI sin enmascarar rechazado');
select throws_ok($$ insert into public.expedientes (codigo, asesor_id, cliente_nombres, monto, plazo_meses, voluntad_comentario)
  values ('EXP-2027-9001', '00000000-0000-0000-0000-0000000000a1', 'X', 15000, 12, 'Llamar al 987 654 321') $$, '23514', null, 'comentario de voluntad con celular rechazado');
select throws_ok($$ insert into public.expedientes (codigo, asesor_id, cliente_nombres, monto, plazo_meses, voluntad_comentario)
  values ('EXP-2027-9001', '00000000-0000-0000-0000-0000000000a1', 'X', 15000, 12, 'DNI 45879632') $$, '23514', null, 'comentario de voluntad con DNI rechazado');
select throws_ok($$ insert into public.expedientes (codigo, asesor_id, cliente_nombres, monto, plazo_meses, estado)
  values ('EXP-2027-9001', '00000000-0000-0000-0000-0000000000a1', 'X', 15000, 12, 'inventado') $$, '23514', null, 'estado fuera de la lista rechazado');
select throws_ok($$ insert into public.expedientes (codigo, asesor_id, cliente_nombres, monto, plazo_meses, estado)
  values ('EXP-2027-9001', '00000000-0000-0000-0000-0000000000a1', 'X', 15000, 12, 'descartado') $$, '23514', null, 'descarte sin motivo ni comentario rechazado');

select throws_ok($$ insert into public.decisiones (expediente_id, rol, decision, usuario_id)
  select id, 'riesgos', 'observa', '00000000-0000-0000-0000-0000000000a1' from public.expedientes where codigo = 'EXP-2027-9000' $$,
  '23514', null, 'observar sin comentario rechazado');
select throws_ok($$ insert into public.bitacora (expediente_id, evento)
  select id, 'evento_inventado' from public.expedientes where codigo = 'EXP-2027-9000' $$,
  '23514', null, 'evento fuera de la lista de la bitácora rechazado');
select throws_ok($$ insert into public.meses_importados (expediente_id, mes, ventas, costo_ventas, gastos_negocio)
  select id, '2026-13', 1000, 500, 100 from public.expedientes where codigo = 'EXP-2027-9000' $$,
  '23514', null, 'mes 2026-13 rechazado');
select throws_ok($$ insert into public.meses_importados (expediente_id, mes, ventas, costo_ventas, gastos_negocio)
  select id, '2026-02', -1, 500, 100 from public.expedientes where codigo = 'EXP-2027-9000' $$,
  '23514', null, 'ventas negativas rechazadas');
select throws_ok($$ insert into public.factores_capacidad (version, ciiu, producto, monto_desde, monto_hasta, factor, vigente_desde)
  values ('F-2026-02', '4771', 'Activo fijo', 0, 50000, 1, '2026-01-01') $$, '23514', null, 'factor 1 en la matriz rechazado');
select throws_ok($$ insert into public.factores_capacidad (version, ciiu, producto, monto_desde, monto_hasta, factor, vigente_desde)
  values ('F-2026-02', '1520', 'Capital de trabajo MYPE', 40000, 60000, 0.80, '2026-06-01') $$, '23514', null, 'rango superpuesto en la matriz rechazado');

select * from finish();
rollback;
