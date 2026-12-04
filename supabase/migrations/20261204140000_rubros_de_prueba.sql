-- Rubros de prueba para el equipo (pedido de Scott, 2026-12-04). Datos sintéticos e ilustrativos:
-- el factor 0.85 de la matriz F-2026-01 no representa condiciones de Caja Trujillo (PLN-PA-065).
-- La API acepta cualquier CIIU de 4 dígitos (openapi: negocio.ciiu).
insert into public.catalogo_ciiu (codigo, descripcion) values
  ('5610', 'Restaurantes y venta de comida'),
  ('4711', 'Bodega (venta al por menor de abarrotes)'),
  ('1071', 'Panadería'),
  ('4752', 'Ferretería'),
  ('1410', 'Confección de prendas de vestir'),
  ('4922', 'Transporte de pasajeros (mototaxi)')
on conflict (codigo) do nothing;

insert into public.factores_capacidad (version, ciiu, producto, monto_desde, monto_hasta, factor, vigente_desde)
select 'F-2026-01', c, 'Capital de trabajo MYPE', 0, 50000, 0.85, '2026-01-01'
from unnest(array['5610', '4711', '1071', '4752', '1410', '4922']) as c
where not exists (
  select 1 from public.factores_capacidad f
  where f.ciiu = c and f.producto = 'Capital de trabajo MYPE' and f.version = 'F-2026-01'
);
