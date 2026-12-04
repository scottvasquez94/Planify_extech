-- PLN-T-020 · Datos de referencia que la base necesita en cualquier ambiente (spec-pack/07 §2.1).
-- Valores ilustrativos: no representan condiciones de Caja Trujillo (PLN-RN-053).

insert into public.parametros (clave, valor, descripcion) values
  ('tea', 0.30, 'TEA ilustrativa (30%)'),
  ('seguro_mensual', 0.0008, 'Seguro de desgravamen mensual ilustrativo (0.08%)'),
  ('confianza_estimado', 0.7, 'Confianza de un mes con dato estimado (PLN-PA-065)'),
  ('tolerancia_cuadre', 1.00, 'Diferencia máxima en soles para que un mes cuadre (PLN-RN-021)'),
  ('meses_minimos', 6, 'Meses validados mínimos para pasar a validado (PLN-RN-025)'),
  ('anio_evaluado', 2026, 'Año de los meses evaluados en la demo'),
  ('referencias_minimas', 2, 'Referencias mínimas para voluntad de pago positiva (PLN-RN-070)'),
  ('max_meses_diferimiento', 2, 'Meses máximos con interés o seguro diferido (PLN-RN-016)');

insert into public.catalogo_distritos (distrito, provincia) values
  ('Trujillo', 'Trujillo'),
  ('El Porvenir', 'Trujillo'),
  ('Laredo', 'Trujillo'),
  ('Moche', 'Trujillo'),
  ('Salaverry', 'Trujillo'),
  ('Virú', 'Virú'),
  ('Chao', 'Virú'),
  ('Casa Grande', 'Ascope'),
  ('Cascas', 'Gran Chimú');

insert into public.catalogo_ciiu (codigo, descripcion) values
  ('1520', 'Fabricación de calzado'),
  ('0122', 'Cultivo agrícola (caso del agricultor)'),
  ('4771', 'Venta al por menor de prendas de vestir');

insert into public.factores_capacidad (version, ciiu, producto, monto_desde, monto_hasta, factor, vigente_desde) values
  ('F-2026-01', '1520', 'Capital de trabajo MYPE', 0, 50000, 0.85, '2026-01-01'),
  ('F-2026-01', '0122', 'Capital de trabajo MYPE', 0, 50000, 0.85, '2026-01-01'),
  ('F-2026-01', '4771', 'Capital de trabajo MYPE', 0, 50000, 0.85, '2026-01-01');
