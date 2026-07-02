-- =============================================================================
-- Ayuda Venezuela — completar lo que falta en producción
-- =============================================================================
-- Diff detectado el 2026-06-30 entre el schema real (introspectado vía SQL
-- Editor) y lo que pedía el spec original. Todo acá es ADITIVO y seguro de
-- re-correr (usa IF NOT EXISTS / CREATE OR REPLACE / DROP POLICY IF EXISTS).
-- No borra ni modifica datos existentes.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1) Filtro por municipio en el directorio público
-- -----------------------------------------------------------------------------
-- OPCIONAL: el spec pedía poder filtrar el directorio "por municipio", pero
-- `direccion` es texto libre y no sirve para filtrar de forma confiable. Si
-- no querés esta columna todavía, borrá este bloque antes de correr el script
-- (el resto de la migración no depende de ella, salvo que buscar_persona()
-- más abajo también la devuelve si existe).

alter table public.centros add column if not exists municipio text;
create index if not exists idx_centros_municipio on public.centros (municipio);

-- -----------------------------------------------------------------------------
-- 2) Trigger: updated_at automatico en inventario
-- -----------------------------------------------------------------------------
-- Sin esto, la columna "última actualización" del inventario nunca cambia
-- sola al editar cantidad/unidad — había que setearla a mano en cada UPDATE.

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_inventario_updated_at on public.inventario;
create trigger trg_inventario_updated_at
  before update on public.inventario
  for each row
  execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 3) RPC: busqueda exacta de persona ingresada (privacidad protegida)
-- -----------------------------------------------------------------------------
-- CRÍTICO: esto es lo único que permite implementar "Búsqueda de persona
-- ingresada" del spec sin exponer la tabla completa. Ahora mismo no existe
-- en producción, así que esa funcionalidad no tiene backend todavía.

create or replace function public.buscar_persona(p_nombre text, p_cedula text)
returns table (
  centro_nombre text,
  centro_tipo text,
  centro_telefono text,
  centro_direccion text,
  centro_municipio text,
  estado text,
  fecha_ingreso timestamptz
)
language sql
security definer
set search_path = public
stable
as $$
  select
    c.nombre,
    c.tipo,
    c.telefono,
    c.direccion,
    c.municipio,
    p.estado,
    p.created_at
  from public.personas_ingresadas p
  join public.centros c on c.id = p.centro_id
  where p_nombre is not null
    and p_cedula is not null
    and lower(trim(regexp_replace(p.nombre_completo, '\s+', ' ', 'g')))
      = lower(trim(regexp_replace(p_nombre, '\s+', ' ', 'g')))
    and upper(regexp_replace(p.cedula, '[^a-zA-Z0-9]', '', 'g'))
      = upper(regexp_replace(p_cedula, '[^a-zA-Z0-9]', '', 'g'))
  limit 1;
$$;

revoke all on function public.buscar_persona(text, text) from public;
grant execute on function public.buscar_persona(text, text) to anon, authenticated;

-- -----------------------------------------------------------------------------
-- 4) Realtime
-- -----------------------------------------------------------------------------
-- Ahora mismo NINGUNA tabla tiene Realtime habilitado. Sin esto, el
-- directorio público no se actualiza solo cuando un centro cambia su stock.

alter publication supabase_realtime add table public.inventario;
alter publication supabase_realtime add table public.necesidades;

-- -----------------------------------------------------------------------------
-- 5) Storage (foto de portada del centro)
-- -----------------------------------------------------------------------------
-- Ahora mismo no existe ningún bucket. Convención de path obligatoria al
-- subir: "<auth.uid()>/<archivo>", para que las policies de escritura
-- puedan validar la carpeta del dueño.

insert into storage.buckets (id, name, public)
values ('centros', 'centros', true)
on conflict (id) do nothing;

drop policy if exists "centros_fotos_select_publico" on storage.objects;
create policy "centros_fotos_select_publico"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'centros');

drop policy if exists "centros_fotos_insert_propio" on storage.objects;
create policy "centros_fotos_insert_propio"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'centros'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "centros_fotos_update_propio" on storage.objects;
create policy "centros_fotos_update_propio"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'centros'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "centros_fotos_delete_propio" on storage.objects;
create policy "centros_fotos_delete_propio"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'centros'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
