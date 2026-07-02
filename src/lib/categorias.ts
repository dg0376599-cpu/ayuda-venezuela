import type { CategoriaInsumo, TallaRangoEdad } from "@/types/database";

export const CATEGORIAS_INSUMO: { value: CategoriaInsumo; label: string }[] = [
  { value: "juguetes", label: "Juguetes" },
  { value: "ropa_infantil", label: "Ropa infantil" },
];

export const TALLAS_RANGO_EDAD: TallaRangoEdad[] = [
  "0-2 años",
  "3-5 años",
  "6-8 años",
  "9-12 años",
];

export function categoriaLabel(categoria: CategoriaInsumo | null): string | null {
  return CATEGORIAS_INSUMO.find((c) => c.value === categoria)?.label ?? null;
}
