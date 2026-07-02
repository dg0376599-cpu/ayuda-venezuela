"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { Centro } from "@/types/database";

type CentroActivoContextValue = {
  centros: Centro[];
  centroActivo: Centro;
  esDueno: boolean;
  setCentroActivoId: (id: string) => void;
  actualizarCentroActivo: (cambios: Partial<Centro>) => void;
};

const CentroActivoContext = createContext<CentroActivoContextValue | null>(null);

export function CentroActivoProvider({
  centros,
  centroActivo,
  esDueno,
  setCentroActivoId,
  actualizarCentroActivo,
  children,
}: CentroActivoContextValue & { children: ReactNode }) {
  return (
    <CentroActivoContext.Provider
      value={{ centros, centroActivo, esDueno, setCentroActivoId, actualizarCentroActivo }}
    >
      {children}
    </CentroActivoContext.Provider>
  );
}

export function useCentroActivo() {
  const ctx = useContext(CentroActivoContext);
  if (!ctx) {
    throw new Error("useCentroActivo() debe usarse dentro de /centro/dashboard");
  }
  return ctx;
}
