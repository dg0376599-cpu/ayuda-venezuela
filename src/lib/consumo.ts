import { GlassWater, Package, Pill, UtensilsCrossed, type LucideIcon } from "lucide-react";
import type { TipoConsumo } from "@/types/database";

export const TIPOS_CONSUMO: { value: TipoConsumo; label: string; Icono: LucideIcon }[] = [
  { value: "comida", label: "Comida", Icono: UtensilsCrossed },
  { value: "bebida", label: "Bebida", Icono: GlassWater },
  { value: "medicamento", label: "Medicamento", Icono: Pill },
  { value: "otro", label: "Otro (ropa, colchones, etc.)", Icono: Package },
];

export function tipoConsumoInfo(tipo: TipoConsumo) {
  return TIPOS_CONSUMO.find((t) => t.value === tipo) ?? TIPOS_CONSUMO[3];
}
