export const ESTADOS_PERSONA = ["estable", "en observación", "grave", "dado de alta"] as const;
export type EstadoPersona = (typeof ESTADOS_PERSONA)[number];

const ESTADO_INFO: Record<EstadoPersona, { label: string; className: string }> = {
  grave: { label: "Grave", className: "bg-accent text-white" },
  "en observación": { label: "En observación", className: "bg-orange-400 text-white" },
  estable: { label: "Estable", className: "bg-green-600 text-white" },
  "dado de alta": { label: "Dado de alta", className: "bg-foreground/10 text-foreground" },
};

const ESTADO_DESCONOCIDO = { label: "Sin estado", className: "bg-foreground/10 text-foreground" };

// La columna `estado` es texto libre en la base (sin CHECK), así que en
// teoría podría tener un valor fuera de ESTADOS_PERSONA. Este helper evita
// que eso rompa el render.
export function estadoInfo(estado: string | null): { label: string; className: string } {
  if (estado && estado in ESTADO_INFO) {
    return ESTADO_INFO[estado as EstadoPersona];
  }
  return estado ? { label: estado, className: ESTADO_DESCONOCIDO.className } : ESTADO_DESCONOCIDO;
}
