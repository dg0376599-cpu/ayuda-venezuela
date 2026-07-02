"use client";

import { useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useCentroActivo } from "@/components/dashboard/CentroActivoContext";
import { aplicarCambioRealtime } from "@/lib/realtime";
import { formatearHaceTiempo } from "@/lib/tiempo";
import { tableActionClass } from "@/components/forms/Field";
import type { AvisoLlegada } from "@/types/database";

export default function AvisosLlegadaPage() {
  const { centroActivo } = useCentroActivo();
  const supabase = useMemo(() => createClient(), []);

  const [avisos, setAvisos] = useState<AvisoLlegada[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [verAtendidos, setVerAtendidos] = useState(false);

  // Carga inicial y cada vez que cambia el centro activo.
  useEffect(() => {
    let activo = true;

    (async () => {
      setCargando(true);
      const { data, error: fetchError } = await supabase
        .from("avisos_llegada")
        .select("*")
        .eq("centro_id", centroActivo.id)
        .order("created_at", { ascending: false });

      if (!activo) return;
      if (fetchError) setError(fetchError.message);
      else {
        setAvisos(data ?? []);
        setError(null);
      }
      setCargando(false);
    })();

    return () => {
      activo = false;
    };
  }, [supabase, centroActivo.id]);

  // Realtime: los avisos nuevos (o marcados como atendidos) aparecen solos.
  useEffect(() => {
    const channel = supabase
      .channel(`avisos-llegada-${centroActivo.id}`)
      .on<AvisoLlegada>(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "avisos_llegada",
          filter: `centro_id=eq.${centroActivo.id}`,
        },
        (payload) =>
          setAvisos((prev) =>
            aplicarCambioRealtime(prev, payload).sort((a, b) =>
              b.created_at.localeCompare(a.created_at),
            ),
          ),
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [supabase, centroActivo.id]);

  async function handleMarcarAtendido(id: string) {
    const { error: updateError } = await supabase
      .from("avisos_llegada")
      .update({ atendido: true })
      .eq("id", id);
    if (updateError) {
      setError(updateError.message);
      return;
    }
    // No esperamos a que Realtime nos devuelva nuestro propio cambio:
    // reflejarlo de una vez evita que el botón parezca no hacer nada.
    setAvisos((prev) => prev.map((a) => (a.id === id ? { ...a, atendido: true } : a)));
  }

  const avisosVisibles = avisos.filter((a) => verAtendidos || !a.atendido);
  const cantidadAtendidos = avisos.filter((a) => a.atendido).length;

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-foreground">Avisos de llegada</h1>
          <p className="text-foreground/60">
            Donantes que avisaron que van en camino a {centroActivo.nombre}.
          </p>
        </div>
        {cantidadAtendidos > 0 && (
          <label className="flex items-center gap-2 text-sm text-foreground/70">
            <input
              type="checkbox"
              checked={verAtendidos}
              onChange={(e) => setVerAtendidos(e.target.checked)}
              className="h-4 w-4"
            />
            Ver atendidos ({cantidadAtendidos})
          </label>
        )}
      </div>

      {error && (
        <p className="rounded-lg bg-accent/10 px-4 py-3 text-sm text-accent-dark">{error}</p>
      )}

      {cargando ? (
        <p className="text-foreground/60">Cargando...</p>
      ) : avisosVisibles.length === 0 ? (
        <p className="text-foreground/60">
          {avisos.length === 0
            ? "Todavía no recibiste avisos de llegada."
            : "No hay avisos pendientes."}
        </p>
      ) : (
        <ul className="flex flex-col gap-3">
          {avisosVisibles.map((a) => (
            <li
              key={a.id}
              className={`flex flex-col gap-1 rounded-lg border border-foreground/10 px-4 py-3 ${
                a.atendido ? "opacity-60" : ""
              }`}
            >
              <div className="flex items-center justify-between gap-3">
                <span className="font-semibold text-foreground">
                  {a.nombre_visitante || "Alguien"}
                </span>
                <span className="text-xs text-foreground/50">
                  {formatearHaceTiempo(a.created_at)}
                </span>
              </div>
              {a.telefono_visitante && (
                <p className="text-sm text-foreground/70">Tel: {a.telefono_visitante}</p>
              )}
              {a.que_lleva && <p className="text-sm text-foreground/70">Trae: {a.que_lleva}</p>}

              {!a.atendido && (
                <button
                  onClick={() => handleMarcarAtendido(a.id)}
                  className={`${tableActionClass} mt-1 w-fit text-sm font-medium text-accent`}
                >
                  Marcar como atendido
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
