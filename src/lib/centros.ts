import type { TipoCentro, Urgencia } from "@/types/database";

export const TIPOS_CENTRO: { value: TipoCentro; label: string }[] = [
  { value: "acopio", label: "Centro de acopio" },
  { value: "refugio", label: "Refugio" },
  { value: "hospital", label: "Hospital" },
  { value: "otro", label: "Otro" },
];

export const URGENCIAS_ORDEN: Urgencia[] = ["alta", "media", "baja"];

export const URGENCIA_INFO: Record<Urgencia, { label: string; className: string }> = {
  alta: { label: "Alta", className: "bg-accent text-white" },
  media: { label: "Media", className: "bg-orange-400 text-white" },
  baja: { label: "Baja", className: "bg-foreground/10 text-foreground" },
};

export function compararUrgencia(a: Urgencia, b: Urgencia): number {
  return URGENCIAS_ORDEN.indexOf(a) - URGENCIAS_ORDEN.indexOf(b);
}

// Convierte un teléfono en formato local ("0414-1234567", "+58 414...") al
// formato que espera wa.me: código de país + número, solo dígitos.
export function formatearTelefonoWhatsApp(telefono: string): string {
  let digits = telefono.replace(/\D/g, "");
  if (digits.startsWith("0")) digits = digits.slice(1);
  if (!digits.startsWith("58")) digits = `58${digits}`;
  return digits;
}
