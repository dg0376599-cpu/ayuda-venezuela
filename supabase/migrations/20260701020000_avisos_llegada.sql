-- =============================================================================
-- Ayuda Venezuela — avisos de llegada ("voy en camino")
-- =============================================================================
-- Esta tabla ya existía en producción (creada por fuera de estas migraciones,
-- con nombre_visitante/telefono_visitante en vez de nombre/telefono) antes de
-- que se pidiera esta migración. Este archivo es un espejo de la estructura
-- real + el fix de índices/grants que faltaban.
-- =============================================================================

create table if not exists public.avisos_llegada (
  id uuid primary key default gen_random_uuid(),
  centro_id uuid references public.centros(id) on delete cascade not null,
  nombre_visitante text,
  telefono_visitante text,
  que_lleva text,
  created_at timestamptz default now()
);

create index if not exists idx_avisos_llegada_centro_id on public.avisos_llegada (centro_id);
create index if not exists idx_avisos_llegada_created_at on public.avisos_llegada (created_at desc);

alter table public.avisos_llegada enable row level security;

drop policy if exists "Cualquiera avisa llegada" on public.avisos_llegada;
create policy "Cualquiera avisa llegada"
  on public.avisos_llegada for insert
  to anon, authenticated
  with check (true);

drop policy if exists "Centro ve sus avisos" on public.avisos_llegada;
create policy "Centro ve sus avisos"
  on public.avisos_llegada for select
  to authenticated
  using (
    exists (
      select 1 from public.centros c
      where c.id = avisos_llegada.centro_id and c.user_id = auth.uid()
    )
  );

-- TRUNCATE/REFERENCES/TRIGGER habían quedado otorgados a anon/authenticated
-- sin hacer falta (probablemente un default de cuando se creó la tabla).
-- TRUNCATE en particular permite vaciar la tabla entera, así que se saca
-- por mínimo privilegio. Lo que sí falta es SELECT/INSERT.
revoke truncate, references, trigger on public.avisos_llegada from anon, authenticated;

grant usage on schema public to anon, authenticated;
grant insert on public.avisos_llegada to anon, authenticated;
grant select on public.avisos_llegada to authenticated;
