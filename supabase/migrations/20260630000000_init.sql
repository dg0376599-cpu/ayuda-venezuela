-- =============================================================================
-- Ayuda Venezuela — esquema base
-- =============================================================================
-- Este archivo es un ESPEJO de lo que ya existe en la base de datos de
-- producción (creado a mano desde el SQL Editor de Supabase). Se reescribió
-- el 2026-06-30 después de introspeccionar el schema real para que el repo
-- deje de estar desincronizado. Usa `create table if not exists` y
-- `drop policy if exists` + `create policy` para poder re-ejecutarse sin
-- romper nada si ya está aplicado.
--
-- Decisiones reflejadas acá (ya NO incluye lo que se había propuesto antes
-- y nunca se aplicó):
-- - Login de centros: email real + password directo contra Supabase Auth.
--   Sin columna `username` ni email sintético.
-- - `registros_consumo`: tabla agregada manualmente, no estaba en el spec
--   original. Registra consumo de insumos del inventario, opcionalmente
--   asociado a una persona ingresada.
--
-- Lo que TODAVÍA falta (vive en 20260700000000_completar_funciones.sql):
-- trigger de updated_at, RPC buscar_persona, Realtime, bucket de Storage.
-- =============================================================================

create extension if not exists pgcrypto;

-- -----------------------------------------------------------------------------
-- Tablas
-- -----------------------------------------------------------------------------

create table if not exists public.centros (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users not null,
  nombre text not null,
  tipo text not null check (tipo in ('acopio', 'refugio', 'hospital', 'otro')),
  direccion text,
  lat float8,
  lng float8,
  telefono text,
  foto_url text,
  horario text,
  created_at timestamptz default now()
);

create table if not exists public.inventario (
  id uuid primary key default gen_random_uuid(),
  centro_id uuid references public.centros(id) on delete cascade,
  insumo text not null,
  cantidad numeric,
  unidad text,
  updated_at timestamptz default now()
);

create table if not exists public.necesidades (
  id uuid primary key default gen_random_uuid(),
  centro_id uuid references public.centros(id) on delete cascade,
  insumo text not null,
  urgencia text default 'media' check (urgencia in ('baja', 'media', 'alta')),
  created_at timestamptz default now()
);

-- Tabla sensible: jamas se expone via SELECT directo a public/anon.
create table if not exists public.personas_ingresadas (
  id uuid primary key default gen_random_uuid(),
  centro_id uuid references public.centros(id) on delete cascade,
  nombre_completo text not null,
  cedula text not null,
  estado text,
  created_at timestamptz default now()
);

-- Consumo de insumos del inventario, agregada manualmente (no estaba en el
-- spec original). Si inventario_id se borra, el registro de consumo queda
-- huérfano a propósito (on delete no action) para no perder el historial.
create table if not exists public.registros_consumo (
  id uuid primary key default gen_random_uuid(),
  centro_id uuid references public.centros(id) on delete cascade,
  persona_id uuid references public.personas_ingresadas(id) on delete cascade,
  inventario_id uuid references public.inventario(id) not null,
  cantidad numeric not null check (cantidad > 0),
  tipo text default 'comida' check (tipo in ('comida', 'bebida', 'medicamento', 'otro')),
  registrado_en timestamptz default now()
);

-- -----------------------------------------------------------------------------
-- Indices
-- -----------------------------------------------------------------------------

create index if not exists idx_centros_tipo on public.centros (tipo);

create index if not exists idx_inventario_centro_id on public.inventario (centro_id);
create index if not exists idx_necesidades_centro_id on public.necesidades (centro_id);
create index if not exists idx_personas_centro_id on public.personas_ingresadas (centro_id);

create index if not exists idx_consumo_centro_id on public.registros_consumo (centro_id);
create index if not exists idx_consumo_persona_id on public.registros_consumo (persona_id);
create index if not exists idx_consumo_inventario_id on public.registros_consumo (inventario_id);

-- Indices de expresion para que buscar_persona() funcione rapido y de forma
-- "exacta pero tolerante" a mayusculas/espacios/guiones.
create index if not exists idx_personas_nombre_normalizado
  on public.personas_ingresadas (lower(trim(regexp_replace(nombre_completo, '\s+', ' ', 'g'))));
create index if not exists idx_personas_cedula_normalizada
  on public.personas_ingresadas (upper(regexp_replace(cedula, '[^a-zA-Z0-9]', '', 'g')));

-- -----------------------------------------------------------------------------
-- Row Level Security
-- -----------------------------------------------------------------------------

alter table public.centros enable row level security;
alter table public.inventario enable row level security;
alter table public.necesidades enable row level security;
alter table public.personas_ingresadas enable row level security;
alter table public.registros_consumo enable row level security;

-- ===== centros =====
drop policy if exists "Lectura publica de centros" on public.centros;
create policy "Lectura publica de centros"
  on public.centros for select
  to anon, authenticated
  using (true);

drop policy if exists "Dueno crea su centro" on public.centros;
create policy "Dueno crea su centro"
  on public.centros for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Dueno edita su centro" on public.centros;
create policy "Dueno edita su centro"
  on public.centros for update
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Dueno borra su centro" on public.centros;
create policy "Dueno borra su centro"
  on public.centros for delete
  to authenticated
  using (auth.uid() = user_id);

-- ===== inventario =====
drop policy if exists "Lectura publica de inventario" on public.inventario;
create policy "Lectura publica de inventario"
  on public.inventario for select
  to anon, authenticated
  using (true);

drop policy if exists "Dueno gestiona inventario" on public.inventario;
create policy "Dueno gestiona inventario"
  on public.inventario for all
  to authenticated
  using (
    exists (
      select 1 from public.centros c
      where c.id = inventario.centro_id and c.user_id = auth.uid()
    )
  );

-- ===== necesidades =====
drop policy if exists "Lectura publica de necesidades" on public.necesidades;
create policy "Lectura publica de necesidades"
  on public.necesidades for select
  to anon, authenticated
  using (true);

drop policy if exists "Dueno gestiona necesidades" on public.necesidades;
create policy "Dueno gestiona necesidades"
  on public.necesidades for all
  to authenticated
  using (
    exists (
      select 1 from public.centros c
      where c.id = necesidades.centro_id and c.user_id = auth.uid()
    )
  );

-- ===== personas_ingresadas (tabla sensible) =====
-- A propósito SIN policy de SELECT pública. El público solo accede via la
-- funcion buscar_persona() (security definer, ver siguiente migración).
drop policy if exists "Dueno gestiona personas" on public.personas_ingresadas;
create policy "Dueno gestiona personas"
  on public.personas_ingresadas for all
  to authenticated
  using (
    exists (
      select 1 from public.centros c
      where c.id = personas_ingresadas.centro_id and c.user_id = auth.uid()
    )
  );

-- ===== registros_consumo (tabla operativa, tampoco pública) =====
drop policy if exists "Dueno gestiona consumo" on public.registros_consumo;
create policy "Dueno gestiona consumo"
  on public.registros_consumo for all
  to authenticated
  using (
    exists (
      select 1 from public.centros c
      where c.id = registros_consumo.centro_id and c.user_id = auth.uid()
    )
  );
