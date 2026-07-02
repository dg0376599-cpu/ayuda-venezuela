import type { RealtimePostgresChangesPayload } from "@supabase/supabase-js";

// Aplica un evento de postgres_changes a una lista en memoria, sin tener
// que volver a pedirle todo a la base de datos en cada cambio.
export function aplicarCambioRealtime<T extends { id: string }>(
  lista: T[],
  payload: RealtimePostgresChangesPayload<T>,
): T[] {
  if (payload.eventType === "INSERT") {
    return [...lista, payload.new];
  }
  if (payload.eventType === "UPDATE") {
    return lista.map((item) => (item.id === payload.new.id ? payload.new : item));
  }
  if (payload.eventType === "DELETE") {
    const idEliminado = payload.old.id;
    return lista.filter((item) => item.id !== idEliminado);
  }
  return lista;
}
