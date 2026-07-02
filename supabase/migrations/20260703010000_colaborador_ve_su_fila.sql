-- =============================================================================
-- Fix: un colaborador no podía leer ni siquiera su PROPIA fila en
-- colaboradores_centro (la única policy de SELECT era "el dueño ve la
-- lista completa"). Sin esto, el dashboard del colaborador no tiene forma
-- de saber a qué centro fue vinculado tras aceptar la invitación.
-- =============================================================================

drop policy if exists "Colaborador ve su propia fila" on public.colaboradores_centro;
create policy "Colaborador ve su propia fila"
  on public.colaboradores_centro for select
  to authenticated
  using (user_id = auth.uid());
