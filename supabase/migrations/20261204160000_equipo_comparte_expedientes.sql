-- PLN-PA-082 (2026-12-04, decisión de Scott): el equipo comparte los expedientes. Toda sesión válida ve y trabaja
-- todos los expedientes (datos sintéticos de la demo), no solo los que creó. Reemplaza "cada sesión ve solo lo suyo"
-- de PLN-PA-080. Se mantienen: sesión obligatoria, escritura solo por RPC, reglas de perfil (Asesor/Riesgos/Comité)
-- y de estado. asesor_id sigue guardando quién creó el expediente.

-- 1. Lectura: todos los expedientes y todo lo que cuelga de ellos
drop policy expedientes_propios on public.expedientes;
create policy expedientes_equipo on public.expedientes for select to authenticated using (true);

-- Las demás tablas usan es_mi_expediente(): ahora basta con que el expediente exista
create or replace function public.es_mi_expediente(p_expediente uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.expedientes e where e.id = p_expediente);
$$;

-- 2. Cambios del Asesor: cualquier sesión con perfil Asesor, sobre cualquier expediente
create or replace function public._verificar_asesor(p_expediente uuid, p_estados text[])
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
  where e.id = p_expediente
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

create or replace function public.rpc_factor_vigente(p_expediente uuid)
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
  select * into e from public.expedientes where id = p_expediente;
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

-- 3. Decisiones de Riesgos y Comité: sobre cualquier expediente (antes, solo los de la propia sesión)
create or replace function public.rpc_registrar_decision(p_expediente uuid, p_decision text, p_comentario text default null)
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
  where id = p_expediente for update;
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

-- 4. La plantilla de S/ 30,000 se copia una sola vez para todo el equipo (antes, una por sesión nueva:
--    con la bandeja compartida la llenaría de copias). Se vuelve a copiar solo si no queda una activa.
create or replace function public.rpc_preparar_demo()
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
    perform pg_advisory_xact_lock(hashtext('plantilla calzado-30000-12'));
    if not exists (
      select 1 from public.bitacora b join public.expedientes e on e.id = b.expediente_id
      where b.evento = 'expediente_creado' and b.detalle ->> 'plantilla' = 'calzado-30000-12'
        and e.estado <> 'descartado'
    ) then
      perform public._copiar_plantilla('calzado-30000-12');
    end if;
  end if;
  select rol into v_rol from public.perfiles where id = v_uid;
  return public._resp(1, case when v_nuevo then 'Demo preparada' else 'Demo lista' end,
                      jsonb_build_object('nuevo', v_nuevo, 'rol', v_rol));
end;
$$;

-- 5. Archivos (Storage): el Asesor sube a cualquier expediente en captura; todos leen
drop policy archivos_subir on storage.objects;
create policy archivos_subir on storage.objects for insert to authenticated
  with check (
    bucket_id = 'archivos'
    and public.rol_actual() = 'asesor'
    and exists (
      select 1 from public.expedientes e
      where e.id::text = (storage.foldername(name))[1]
        and e.estado = 'en_captura'
    )
  );

drop policy archivos_leer on storage.objects;
create policy archivos_leer on storage.objects for select to authenticated
  using (
    bucket_id = 'archivos'
    and exists (
      select 1 from public.expedientes e
      where e.id::text = (storage.foldername(name))[1]
    )
  );
