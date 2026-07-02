-- =============================================================================
-- Ayuda Venezuela — 5 funcionalidades nuevas: registro de consumo (RLS ya
-- existía), archivar avisos, panel de admin, alerta de inventario (sin SQL,
-- es solo frontend) y reportar centro.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 0) Fix relayado desde la sesión de VS Code: avisos_llegada.centro_id no
--    tenía ON DELETE CASCADE, así que borrar un centro de prueba con avisos
--    fallaba por violación de FK. Lo agregamos de una vez.
-- -----------------------------------------------------------------------------

alter table public.avisos_llegada drop constraint if exists avisos_llegada_centro_id_fkey;
alter table public.avisos_llegada
  add constraint avisos_llegada_centro_id_fkey
  foreign key (centro_id) references public.centros(id) on delete cascade;

-- -----------------------------------------------------------------------------
-- 2) Archivar avisos de llegada viejos
-- -----------------------------------------------------------------------------

alter table public.avisos_llegada add column if not exists atendido boolean not null default false;
create index if not exists idx_avisos_llegada_atendido on public.avisos_llegada (atendido);

-- Hasta ahora avisos_llegada solo tenía policy de INSERT (anon) y SELECT
-- (dueño). Falta UPDATE para poder marcar "atendido".
drop policy if exists "Dueno actualiza sus avisos" on public.avisos_llegada;
create policy "Dueno actualiza sus avisos"
  on public.avisos_llegada for update
  to authenticated
  using (
    exists (
      select 1 from public.centros c
      where c.id = avisos_llegada.centro_id and c.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.centros c
      where c.id = avisos_llegada.centro_id and c.user_id = auth.uid()
    )
  );

grant update on public.avisos_llegada to authenticated;

-- -----------------------------------------------------------------------------
-- 3) Panel de administrador
-- -----------------------------------------------------------------------------

alter table public.centros add column if not exists activo boolean not null default true;
create index if not exists idx_centros_activo on public.centros (activo);

-- Tabla de admins: sin ninguna policy ni GRANT hacia anon/authenticated a
-- propósito. Nadie puede leerla ni escribirla vía la API, ni siquiera un
-- admin logueado — se gestiona a mano desde el SQL Editor. El único acceso
-- es a través de la función es_admin() (security definer, más abajo).
create table if not exists public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);
alter table public.admins enable row level security;

create or replace function public.es_admin()
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (select 1 from public.admins a where a.user_id = auth.uid());
$$;

revoke all on function public.es_admin() from public;
-- Debe poder ejecutarse también como anon: la policy de SELECT de centros
-- (de abajo) la evalúa para CUALQUIER lector del directorio público, y sin
-- este grant Postgres rechaza la policy entera con "permission denied".
grant execute on function public.es_admin() to anon, authenticated;

-- El directorio público deja de mostrar centros desactivados. El dueño
-- sigue viendo el suyo aunque esté desactivado (para saber que lo está), y
-- el admin ve todos.
drop policy if exists "Lectura publica de centros" on public.centros;
create policy "Lectura publica de centros"
  on public.centros for select
  to anon, authenticated
  using (activo = true or user_id = auth.uid() or public.es_admin());

-- El dueño sigue editando solo lo suyo (policy ya existente); el admin
-- puede además activar/desactivar cualquier centro.
drop policy if exists "Admin actualiza cualquier centro" on public.centros;
create policy "Admin actualiza cualquier centro"
  on public.centros for update
  to authenticated
  using (public.es_admin())
  with check (public.es_admin());

-- -----------------------------------------------------------------------------
-- 5) Reportar centro
-- -----------------------------------------------------------------------------

create table if not exists public.reportes_centro (
  id uuid primary key default gen_random_uuid(),
  centro_id uuid references public.centros(id) on delete cascade not null,
  motivo text not null check (
    motivo in ('informacion_falsa', 'centro_no_existe', 'comportamiento_sospechoso', 'otro')
  ),
  descripcion text,
  created_at timestamptz default now()
);

create index if not exists idx_reportes_centro_centro_id on public.reportes_centro (centro_id);

alter table public.reportes_centro enable row level security;

-- Cualquiera puede reportar, sin sesión.
drop policy if exists "Cualquiera reporta un centro" on public.reportes_centro;
create policy "Cualquiera reporta un centro"
  on public.reportes_centro for insert
  to anon, authenticated
  with check (true);

-- Solo el admin puede leer los reportes (nunca el dueño del centro reportado).
drop policy if exists "Admin lee reportes" on public.reportes_centro;
create policy "Admin lee reportes"
  on public.reportes_centro for select
  to authenticated
  using (public.es_admin());

grant usage on schema public to anon, authenticated;
grant insert on public.reportes_centro to anon, authenticated;
grant select on public.reportes_centro to authenticated;
