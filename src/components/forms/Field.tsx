import type { ReactNode } from "react";

export const inputClass =
  "h-12 w-full rounded-lg border border-foreground/20 bg-background px-3 text-base text-foreground placeholder:text-foreground/40 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/30";

export const primaryButtonClass =
  "flex h-14 w-full items-center justify-center rounded-xl bg-accent px-6 text-lg font-semibold text-white transition-colors hover:bg-accent-dark disabled:cursor-not-allowed disabled:opacity-50";

// Para links/botones de acción chicos dentro de tablas o listas (Editar,
// Eliminar, Guardar...). El padding + margen negativo agranda el área
// tocable a ~44px sin cambiar el espaciado visual entre elementos.
export const tableActionClass = "inline-flex min-h-11 items-center px-1 -mx-1 py-2 -my-2";

export function Field({
  label,
  htmlFor,
  children,
}: {
  label: string;
  htmlFor: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={htmlFor} className="text-sm font-medium text-foreground">
        {label}
      </label>
      {children}
    </div>
  );
}
