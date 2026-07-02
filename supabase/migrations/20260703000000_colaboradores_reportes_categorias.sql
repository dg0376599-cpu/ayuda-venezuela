-- =============================================================================
-- Ayuda Venezuela — colaboradores por centro, reportes más específicos con
-- revisión de admin, y categorías de donación para niños.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1) Colaboradores por centro
-- -----------------------------------------------------------------------------

create table if not exists public.colaboradores_centro (
  id uuid primary key default gen_random_uuid(),
  centro_id uuid references public.centros(id) on delete cascade not null,
  email_invitado text not null,
  user_id uuid references auth.users(id) on delete cascade,
  invitado_en timestamptz not null default now(),
  aceptado boolean not null default false
);

create index if not exists idx_colaboradores_centro_id on public.colaboradores_centro (centro_id);
create index if not exists idx_colaboradores_user_id on public.colaboradores_centro (user_id);
create index if not exists idx_colaboradores_email on public.colaboradores_centro (lower(email_invitado));

-- Evita invitar dos veces al mismo email para el mismo centro.
create unique index if not exists uq_colaboradores_centro_email
  on public.colaboradores_centro (centro_id, lower(email_invitado));

alter table public.colaboradores_centro enable row level security;

drop policy if exists "Dueno invita colaboradores" on public.colaboradores_centro;
create policy "Dueno invita colaboradores"
  on public.colaboradores_centro for insert
  to authenticated
  with check (
    exists (
      select 1 from public.centros c
      where c.id = colaboradores_centro.centro_id and c.user_id = auth.uid()
    )
  );

drop policy if exists "Dueno ve sus colaboradores" on public.colaboradores_centro;
create policy "Dueno ve sus colaboradores"
  on public.colaboradores_centro for select
  to authenticated
  using (
    exists (
      select 1 from public.centros c
      where c.id = colaboradores_centro.centro_id and c.user_id = auth.uid()
    )
  );

drop policy if exists "Dueno quita colaboradores" on public.colaboradores_centro;
create policy "Dueno quita colaboradores"
  on public.colaboradores_centro for delete
  to authenticated
  using (
    exists (
      select 1 from public.centros c
      where c.id = colaboradores_centro.centro_id and c.user_id = auth.uid()
    )
  );

grant usage on schema public to authenticated;
grant select, insert, delete on public.colaboradores_centro to authenticated;

-- Helper: ¿este usuario puede gestionar este centro (dueño O colaborador ya
-- aceptado)? Se usa desde las policies de inventario/necesidades/personas/
-- avisos/consumo/centros en vez de repetir la misma lógica en cada una.
-- security definer para poder leer `centros`/`colaboradores_centro` sin
-- pisar la RLS de esas tablas (evita recursión al usarse en la propia
-- policy de SELECT de centros).
create or replace function public.puede_gestionar_centro(p_centro_id uuid)
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1 from public.centros c
    where c.id = p_centro_id and c.user_id = auth.uid()
  ) or exists (
    select 1 from public.colaboradores_centro cc
    where cc.centro_id = p_centro_id and cc.user_id = auth.uid() and cc.aceptado = true
  );
$$;

revoke all on function public.puede_gestionar_centro(uuid) from public;
-- anon también, porque la policy de SELECT de centros (abajo) se evalúa
-- para cualquier visitante del directorio público.
grant execute on function public.puede_gestionar_centro(uuid) to anon, authenticated;

-- Se llama justo después de iniciar sesión o registrarse: si el email de la
-- cuenta recién autenticada coincide con una invitación pendiente, la
-- vincula automáticamente. Devuelve cuántas invitaciones aceptó.
create or replace function public.aceptar_invitaciones_pendientes()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_email text;
  v_count integer;
begin
  select email into v_email from auth.users where id = auth.uid();
  if v_email is null then
    return 0;
  end if;

  update public.colaboradores_centro
  set user_id = auth.uid(), aceptado = true
  where lower(email_invitado) = lower(v_email)
    and aceptado = false;

  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

revoke all on function public.aceptar_invitaciones_pendientes() from public;
grant execute on function public.aceptar_invitaciones_pendientes() to authenticated;

-- Centros: el directorio público sigue igual, pero ahora un colaborador
-- aceptado también puede leer su centro (antes solo dueño/admin/activo).
drop policy if exists "Lectura publica de centros" on public.centros;
create policy "Lectura publica de centros"
  on public.centros for select
  to anon, authenticated
  using (activo = true or public.es_admin() or public.puede_gestionar_centro(centros.id));

-- Inventario/necesidades/personas/consumo: mismo patrón "dueño o
-- colaborador", vía la función en vez de repetir el EXISTS a mano.
drop policy if exists "Dueno gestiona inventario" on public.inventario;
create policy "Dueno gestiona inventario"
  on public.inventario for all
  to authenticated
  using (public.puede_gestionar_centro(inventario.centro_id))
  with check (public.puede_gestionar_centro(inventario.centro_id));

drop policy if exists "Dueno gestiona necesidades" on public.necesidades;
create policy "Dueno gestiona necesidades"
  on public.necesidades for all
  to authenticated
  using (public.puede_gestionar_centro(necesidades.centro_id))
  with check (public.puede_gestionar_centro(necesidades.centro_id));

drop policy if exists "Dueno gestiona personas" on public.personas_ingresadas;
create policy "Dueno gestiona personas"
  on public.personas_ingresadas for all
  to authenticated
  using (public.puede_gestionar_centro(personas_ingresadas.centro_id))
  with check (public.puede_gestionar_centro(personas_ingresadas.centro_id));

drop policy if exists "Dueno gestiona consumo" on public.registros_consumo;
create policy "Dueno gestiona consumo"
  on public.registros_consumo for all
  to authenticated
  using (public.puede_gestionar_centro(registros_consumo.centro_id))
  with check (public.puede_gestionar_centro(registros_consumo.centro_id));

-- Avisos de llegada: INSERT sigue siendo público (cualquiera avisa), solo
-- cambian SELECT/UPDATE para incluir colaboradores.
drop policy if exists "Dueno ve sus avisos" on public.avisos_llegada;
create policy "Dueno ve sus avisos"
  on public.avisos_llegada for select
  to authenticated
  using (public.puede_gestionar_centro(avisos_llegada.centro_id));

drop policy if exists "Dueno actualiza sus avisos" on public.avisos_llegada;
create policy "Dueno actualiza sus avisos"
  on public.avisos_llegada for update
  to authenticated
  using (public.puede_gestionar_centro(avisos_llegada.centro_id))
  with check (public.puede_gestionar_centro(avisos_llegada.centro_id));

-- Nota a propósito: la edición del PERFIL del centro (nombre, horario, foto)
-- sigue siendo solo del dueño original — no se tocó la policy de UPDATE de
-- centros, solo invitar/quitar colaboradores queda reservado al dueño.

-- -----------------------------------------------------------------------------
-- 2) Reportes más específicos + revisión de admin (no público automático)
-- -----------------------------------------------------------------------------

alter table public.reportes_centro drop constraint if exists reportes_centro_motivo_check;
alter table public.reportes_centro add constraint reportes_centro_motivo_check
  check (motivo in (
    'informacion_falsa',
    'centro_no_existe',
    'comportamiento_sospechoso',
    'robo_insumos',
    'abuso_o_maltrato',
    'otro'
  ));

-- Se actualiza a mano desde /admin (usa la policy de UPDATE de admin que ya
-- existe, "Admin actualiza cualquier centro" — no hace falta una nueva).
-- El motivo del reporte NUNCA se expone acá: reportes_centro sigue sin
-- policy de SELECT pública, esta columna es la única señal pública.
alter table public.centros add column if not exists bajo_revision boolean not null default false;

-- -----------------------------------------------------------------------------
-- 3) Categorías de donación para niños
-- -----------------------------------------------------------------------------
-- Nullable a propósito: la inmensa mayoría de insumos siguen siendo texto
-- libre sin categorizar. Esto solo etiqueta juguetes/ropa infantil para
-- poder mostrar/filtrar el campo de talla en esos casos puntuales.

alter table public.inventario add column if not exists categoria text
  check (categoria is null or categoria in ('juguetes', 'ropa_infantil'));
alter table public.inventario add column if not exists talla_rango_edad text
  check (talla_rango_edad is null or talla_rango_edad in ('0-2 años', '3-5 años', '6-8 años', '9-12 años'));

alter table public.necesidades add column if not exists categoria text
  check (categoria is null or categoria in ('juguetes', 'ropa_infantil'));
alter table public.necesidades add column if not exists talla_rango_edad text
  check (talla_rango_edad is null or talla_rango_edad in ('0-2 años', '3-5 años', '6-8 años', '9-12 años'));
