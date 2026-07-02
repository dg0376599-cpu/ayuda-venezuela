"use client";

import { AlertTriangle } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { tableActionClass } from "@/components/forms/Field";
import { TIPOS_CENTRO } from "@/lib/centros";
import { MOTIVOS_REPORTE, MOTIVO_PRIORITARIO } from "@/lib/reportes";
import type { Centro, ReporteCentro } from "@/types/database";

function formatFecha(iso: string) {
  return new Date(iso).toLocaleString("es-VE", { dateStyle: "short", timeStyle: "short" });
}

export default function AdminPage() {
  const supabase = createClient();

  const [centros, setCentros] = useState<Centro[]>([]);
  const [reportes, setReportes] = useState<ReporteCentro[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let activo = true;

    (async () => {
      setCargando(true);
      const [centrosRes, reportesRes] = await Promise.all([
        supabase.from("centros").select("*").order("created_at", { ascending: false }),
        supabase.from("reportes_centro").select("*").order("created_at", { ascending: false }),
      ]);
      if (!activo) return;
      const fetchError = centrosRes.error || reportesRes.error;
      if (fetchError) {
        setError(fetchError.message);
      } else {
        setCentros(centrosRes.data ?? []);
        setReportes(reportesRes.data ?? []);
        setError(null);
      }
      setCargando(false);
    })();

    return () => {
      activo = false;
    };
  }, [supabase]);

  async function handleToggleActivo(centro: Centro) {
    const { error: updateError } = await supabase
      .from("centros")
      .update({ activo: !centro.activo })
      .eq("id", centro.id);

    if (updateError) {
      setError(updateError.message);
      return;
    }
    setCentros((prev) =>
      prev.map((c) => (c.id === centro.id ? { ...c, activo: !c.activo } : c)),
    );
  }

  async function handleToggleBajoRevision(centro: Centro) {
    const { error: updateError } = await supabase
      .from("centros")
      .update({ bajo_revision: !centro.bajo_revision })
      .eq("id", centro.id);

    if (updateError) {
      setError(updateError.message);
      return;
    }
    setCentros((prev) =>
      prev.map((c) => (c.id === centro.id ? { ...c, bajo_revision: !c.bajo_revision } : c)),
    );
  }

  const centrosPorId = new Map(centros.map((c) => [c.id, c]));

  // Los reportes de abuso/maltrato van primero, sin importar la fecha.
  const reportesOrdenados = useMemo(() => {
    return [...reportes].sort((a, b) => {
      const prioridadA = a.motivo === MOTIVO_PRIORITARIO ? 0 : 1;
      const prioridadB = b.motivo === MOTIVO_PRIORITARIO ? 0 : 1;
      if (prioridadA !== prioridadB) return prioridadA - prioridadB;
      return b.created_at.localeCompare(a.created_at);
    });
  }, [reportes]);

  if (cargando) {
    return <p className="text-foreground/60">Cargando...</p>;
  }

  return (
    <div className="flex flex-col gap-10">
      {error && (
        <p className="rounded-lg bg-accent/10 px-4 py-3 text-sm text-accent-dark">{error}</p>
      )}

      <section className="flex flex-col gap-3">
        <h1 className="text-xl font-bold text-foreground">
          Centros registrados ({centros.length})
        </h1>
        {centros.length === 0 ? (
          <p className="text-foreground/60">Todavía no hay centros registrados.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-170 border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-foreground/10 text-foreground/60">
                  <th className="py-2 pr-4 font-medium">Nombre</th>
                  <th className="py-2 pr-4 font-medium">Tipo</th>
                  <th className="py-2 pr-4 font-medium">Estado</th>
                  <th className="py-2 font-medium">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {centros.map((c) => (
                  <tr key={c.id} className="border-b border-foreground/5">
                    <td className="py-3 pr-4 text-foreground">{c.nombre}</td>
                    <td className="py-3 pr-4 text-foreground/70">
                      {TIPOS_CENTRO.find((t) => t.value === c.tipo)?.label ?? c.tipo}
                    </td>
                    <td className="py-3 pr-4">
                      <div className="flex flex-wrap gap-1.5">
                        <span
                          className={`w-fit rounded-full px-3 py-1 text-xs font-semibold ${
                            c.activo
                              ? "bg-green-600/10 text-green-700"
                              : "bg-foreground/10 text-foreground/60"
                          }`}
                        >
                          {c.activo ? "Activo" : "Desactivado"}
                        </span>
                        {c.bajo_revision && (
                          <span className="w-fit rounded-full bg-orange-400/15 px-3 py-1 text-xs font-semibold text-orange-700">
                            Bajo revisión
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-3">
                      <div className="flex flex-wrap gap-3">
                        <button
                          onClick={() => handleToggleActivo(c)}
                          className={`${tableActionClass} font-medium ${
                            c.activo ? "text-accent-dark" : "text-accent"
                          }`}
                        >
                          {c.activo ? "Desactivar" : "Activar"}
                        </button>
                        <button
                          onClick={() => handleToggleBajoRevision(c)}
                          className={`${tableActionClass} font-medium text-orange-700`}
                        >
                          {c.bajo_revision ? "Quitar de revisión" : "Marcar bajo revisión"}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-bold text-foreground">
          Reportes recibidos ({reportes.length})
        </h2>
        {reportesOrdenados.length === 0 ? (
          <p className="text-foreground/60">No hay reportes.</p>
        ) : (
          <ul className="flex flex-col gap-3">
            {reportesOrdenados.map((r) => {
              const esPrioritario = r.motivo === MOTIVO_PRIORITARIO;
              return (
                <li
                  key={r.id}
                  className={`flex flex-col gap-1 rounded-lg border px-4 py-3 ${
                    esPrioritario
                      ? "border-accent bg-accent/5"
                      : "border-foreground/10"
                  }`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-semibold text-foreground">
                      {centrosPorId.get(r.centro_id)?.nombre ?? "Centro eliminado"}
                    </span>
                    <span className="text-xs text-foreground/50">{formatFecha(r.created_at)}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    {esPrioritario && (
                      <AlertTriangle className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
                    )}
                    <span
                      className={`text-sm font-semibold ${
                        esPrioritario ? "text-accent-dark" : "text-foreground/70"
                      }`}
                    >
                      {esPrioritario && "URGENTE · "}
                      {MOTIVOS_REPORTE.find((m) => m.value === r.motivo)?.label ?? r.motivo}
                    </span>
                  </div>
                  {r.descripcion && <p className="text-sm text-foreground/70">{r.descripcion}</p>}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
