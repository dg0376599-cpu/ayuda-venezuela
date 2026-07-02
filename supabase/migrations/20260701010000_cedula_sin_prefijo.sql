-- =============================================================================
-- Ayuda Venezuela — buscar_persona() ignora el prefijo de nacionalidad
-- =============================================================================
-- Antes, "V-12.345.678" y "12345678" NO matcheaban entre sí: la normalización
-- sacaba mayúsculas/espacios/guiones/puntos pero dejaba la letra inicial
-- (V/E/J/G/P) como parte significativa de la cédula. En la práctica, mucha
-- gente busca sin el prefijo. Ahora se ignora también esa letra inicial.
-- =============================================================================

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
    and regexp_replace(upper(regexp_replace(p.cedula, '[^a-zA-Z0-9]', '', 'g')), '^[VEJGP]', '')
      = regexp_replace(upper(regexp_replace(p_cedula, '[^a-zA-Z0-9]', '', 'g')), '^[VEJGP]', '')
  limit 1;
$$;

revoke all on function public.buscar_persona(text, text) from public;
grant execute on function public.buscar_persona(text, text) to anon, authenticated;
