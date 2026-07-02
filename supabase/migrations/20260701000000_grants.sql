-- =============================================================================
-- Ayuda Venezuela — privilegios de tabla faltantes (GRANT)
-- =============================================================================
-- Las tablas se crearon a mano desde el SQL Editor, así que nunca recibieron
-- los GRANT automáticos que hace el Table Editor de Supabase al crear una
-- tabla desde la UI. Resultado: aunque las policies de RLS son correctas,
-- Postgres rechaza el acceso ANTES de evaluar RLS porque el rol no tiene el
-- privilegio base sobre la tabla ("permission denied for table centros",
-- código 42501). RLS solo restringe filas dentro de lo que el GRANT ya
-- permite a nivel de tabla — no lo reemplaza.
-- =============================================================================

grant usage on schema public to anon, authenticated;

-- Lectura pública (coincide con las policies "Lectura publica de ...")
grant select on
  public.centros,
  public.inventario,
  public.necesidades
to anon;

-- Acceso autenticado: RLS sigue restringiendo a "solo mis filas" en
-- inventario/necesidades/personas_ingresadas/registros_consumo, y a
-- lectura pública + escritura propia en centros.
grant select, insert, update, delete on
  public.centros,
  public.inventario,
  public.necesidades,
  public.personas_ingresadas,
  public.registros_consumo
to authenticated;
