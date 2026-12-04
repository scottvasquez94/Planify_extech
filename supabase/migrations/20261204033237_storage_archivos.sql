-- PLN-T-020 · Carpeta privada para el Excel de datos del negocio (spec-pack/07 §2.1).
-- Ruta: {expediente_id}/{archivo_id}.{ext}. Hasta 5 MB. Solo .xlsx y .csv.
-- Las políticas de acceso (dueño y estado) van en PLN-T-021 (PLN-PA-078): sin ellas, nadie sube ni lee.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'archivos',
  'archivos',
  false,
  5242880,
  array['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'text/csv']
);
