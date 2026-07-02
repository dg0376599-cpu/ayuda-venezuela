import type { MotivoReporte } from "@/types/database";

export const MOTIVOS_REPORTE: { value: MotivoReporte; label: string }[] = [
  { value: "informacion_falsa", label: "Información falsa" },
  { value: "centro_no_existe", label: "El centro no existe" },
  { value: "comportamiento_sospechoso", label: "Comportamiento sospechoso" },
  { value: "robo_insumos", label: "Robo de insumos" },
  { value: "abuso_o_maltrato", label: "Abuso o maltrato" },
  { value: "otro", label: "Otro" },
];

// El único motivo que se destaca con máxima prioridad en /admin.
export const MOTIVO_PRIORITARIO: MotivoReporte = "abuso_o_maltrato";
