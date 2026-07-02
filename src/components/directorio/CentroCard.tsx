"use client";

import Image from "next/image";
import { Flag, Navigation } from "lucide-react";
import { useState, type FormEvent } from "react";
import { createClient } from "@/lib/supabase/client";
import { TIPOS_CENTRO, URGENCIA_INFO, compararUrgencia, formatearTelefonoWhatsApp } from "@/lib/centros";
import { formatearDistancia } from "@/lib/geo";
import { MOTIVOS_REPORTE } from "@/lib/reportes";
import { Field, inputClass } from "@/components/forms/Field";
import type { Centro, MotivoReporte, Necesidad } from "@/types/database";

export default function CentroCard({
  centro,
  necesidades,
  distanciaKm,
}: {
  centro: Centro;
  necesidades: Necesidad[];
  distanciaKm?: number | null;
}) {
  const tipoLabel = TIPOS_CENTRO.find((t) => t.value === centro.tipo)?.label ?? centro.tipo;
  const necesidadesOrdenadas = [...necesidades].sort((a, b) =>
    compararUrgencia(a.urgencia, b.urgencia),
  );

  const [avisoAbierto, setAvisoAbierto] = useState(false);
  const [avisoEnviado, setAvisoEnviado] = useState(false);

  const [reporteAbierto, setReporteAbierto] = useState(false);
  const [reporteEnviado, setReporteEnviado] = useState(false);

  return (
    <article className="flex flex-col gap-3 rounded-xl border border-foreground/10 p-4">
      <div className="flex gap-4">
        <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-lg bg-foreground/10">
          {centro.foto_url && (
            <Image
              src={centro.foto_url}
              alt={centro.nombre}
              fill
              sizes="80px"
              className="object-cover"
            />
          )}
        </div>
        <div className="flex flex-1 flex-col gap-0.5">
          <h3 className="font-semibold text-foreground">{centro.nombre}</h3>
          <span className="text-xs font-medium uppercase tracking-wide text-accent">
            {tipoLabel}
          </span>
          {centro.bajo_revision && (
            <span className="w-fit rounded-full bg-orange-400/15 px-2.5 py-0.5 text-xs font-semibold text-orange-700">
              ⚠️ Centro bajo revisión
            </span>
          )}
          <p className="text-sm text-foreground/70">
            {centro.direccion || "—"}
            {centro.municipio ? `, ${centro.municipio}` : ""}
          </p>
          {distanciaKm != null && (
            <p className="text-sm font-medium text-foreground/50">
              a {formatearDistancia(distanciaKm)}
            </p>
          )}
        </div>
      </div>

      {necesidadesOrdenadas.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {necesidadesOrdenadas.map((n) => (
            <span
              key={n.id}
              className={`rounded-full px-3 py-1 text-xs font-semibold ${URGENCIA_INFO[n.urgencia].className}`}
            >
              {n.insumo}
              {n.categoria === "ropa_infantil" && n.talla_rango_edad
                ? ` (${n.talla_rango_edad})`
                : ""}
            </span>
          ))}
        </div>
      )}

      {/* Fila de botones: nunca comparte espacio con el formulario expandido
          (eso rompía el layout en desktop, aplastando el botón de
          WhatsApp). Usa flex-wrap + min-width en vez de un reparto fijo de
          columnas: si no entran cómodos en una fila, el que sobra se
          envuelve a su propia línea en vez de comprimirse. */}
      {!avisoAbierto && (
        <div className="flex flex-wrap gap-2">
          {centro.telefono && (
            <a
              href={`https://wa.me/${formatearTelefonoWhatsApp(centro.telefono)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex h-11 min-w-40 flex-1 items-center justify-center rounded-lg bg-green-600 text-sm font-semibold text-white transition-colors hover:bg-green-700"
            >
              Escribir por WhatsApp
            </a>
          )}
          {centro.lat != null && centro.lng != null && (
            <a
              href={`https://www.google.com/maps/dir/?api=1&destination=${centro.lat},${centro.lng}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex h-11 min-w-40 flex-1 items-center justify-center gap-1.5 rounded-lg border-2 border-foreground/20 text-sm font-semibold text-foreground transition-colors hover:bg-foreground/5"
            >
              <Navigation className="h-4 w-4" aria-hidden="true" />
              Cómo llegar
            </a>
          )}
          {!avisoEnviado && (
            <button
              onClick={() => setAvisoAbierto(true)}
              className="flex h-11 min-w-40 flex-1 items-center justify-center rounded-lg border-2 border-foreground/20 text-sm font-semibold text-foreground transition-colors hover:bg-foreground/5"
            >
              Voy en camino
            </button>
          )}
        </div>
      )}

      {avisoEnviado && !avisoAbierto && (
        <p className="rounded-lg bg-green-600/10 px-4 py-3 text-sm font-medium text-green-700">
          ¡Listo, el centro ya sabe que vas en camino!
        </p>
      )}

      {avisoAbierto && (
        <AvisoLlegadaFormulario
          centroId={centro.id}
          onCancelar={() => setAvisoAbierto(false)}
          onEnviado={() => {
            setAvisoAbierto(false);
            setAvisoEnviado(true);
          }}
        />
      )}

      {!reporteAbierto && !reporteEnviado && (
        <button
          onClick={() => setReporteAbierto(true)}
          className="flex items-center gap-1.5 self-start text-xs font-medium text-foreground/40 transition-colors hover:text-foreground/70"
        >
          <Flag className="h-3.5 w-3.5" aria-hidden="true" />
          Reportar este centro
        </button>
      )}

      {reporteEnviado && !reporteAbierto && (
        <p className="text-xs text-foreground/50">Gracias, recibimos tu reporte.</p>
      )}

      {reporteAbierto && (
        <ReporteCentroFormulario
          centroId={centro.id}
          onCancelar={() => setReporteAbierto(false)}
          onEnviado={() => {
            setReporteAbierto(false);
            setReporteEnviado(true);
          }}
        />
      )}
    </article>
  );
}

function AvisoLlegadaFormulario({
  centroId,
  onCancelar,
  onEnviado,
}: {
  centroId: string;
  onCancelar: () => void;
  onEnviado: () => void;
}) {
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [nombreVisitante, setNombreVisitante] = useState("");
  const [telefonoVisitante, setTelefonoVisitante] = useState("");
  const [queLleva, setQueLleva] = useState("");

  async function handleEnviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setEnviando(true);
    setError(null);

    const supabase = createClient();
    const { error: insertError } = await supabase.from("avisos_llegada").insert({
      centro_id: centroId,
      nombre_visitante: nombreVisitante || null,
      telefono_visitante: telefonoVisitante || null,
      que_lleva: queLleva || null,
    });

    setEnviando(false);
    if (insertError) {
      setError(insertError.message);
      return;
    }
    onEnviado();
  }

  return (
    <form
      onSubmit={handleEnviar}
      className="flex w-full flex-col gap-3 rounded-lg border border-foreground/10 p-3"
    >
      <Field label="Tu nombre (opcional)" htmlFor={`nombre-visitante-${centroId}`}>
        <input
          id={`nombre-visitante-${centroId}`}
          className={inputClass}
          value={nombreVisitante}
          onChange={(e) => setNombreVisitante(e.target.value)}
        />
      </Field>
      <Field label="Tu teléfono (opcional)" htmlFor={`telefono-visitante-${centroId}`}>
        <input
          id={`telefono-visitante-${centroId}`}
          type="tel"
          className={inputClass}
          value={telefonoVisitante}
          onChange={(e) => setTelefonoVisitante(e.target.value)}
        />
      </Field>
      <Field label="Qué vas a llevar (opcional)" htmlFor={`que-lleva-${centroId}`}>
        <input
          id={`que-lleva-${centroId}`}
          className={inputClass}
          value={queLleva}
          onChange={(e) => setQueLleva(e.target.value)}
        />
      </Field>

      {error && (
        <p className="rounded-lg bg-accent/10 px-3 py-2 text-sm text-accent-dark">{error}</p>
      )}

      <div className="flex gap-2">
        <button
          type="submit"
          disabled={enviando}
          className="flex h-11 flex-1 items-center justify-center rounded-lg bg-accent text-sm font-semibold text-white transition-colors hover:bg-accent-dark disabled:opacity-50"
        >
          {enviando ? "Enviando..." : "Enviar aviso"}
        </button>
        <button
          type="button"
          onClick={onCancelar}
          className="flex h-11 items-center justify-center rounded-lg px-4 text-sm font-medium text-foreground/60 hover:text-foreground"
        >
          Cancelar
        </button>
      </div>
    </form>
  );
}

function ReporteCentroFormulario({
  centroId,
  onCancelar,
  onEnviado,
}: {
  centroId: string;
  onCancelar: () => void;
  onEnviado: () => void;
}) {
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [motivo, setMotivo] = useState<MotivoReporte>(MOTIVOS_REPORTE[0].value);
  const [descripcion, setDescripcion] = useState("");

  async function handleEnviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setEnviando(true);
    setError(null);

    const supabase = createClient();
    const { error: insertError } = await supabase.from("reportes_centro").insert({
      centro_id: centroId,
      motivo,
      descripcion: descripcion || null,
    });

    setEnviando(false);
    if (insertError) {
      setError(insertError.message);
      return;
    }
    onEnviado();
  }

  return (
    <form
      onSubmit={handleEnviar}
      className="flex w-full flex-col gap-3 rounded-lg border border-foreground/10 p-3"
    >
      <Field label="Motivo" htmlFor={`motivo-reporte-${centroId}`}>
        <select
          id={`motivo-reporte-${centroId}`}
          className={inputClass}
          value={motivo}
          onChange={(e) => setMotivo(e.target.value as MotivoReporte)}
        >
          {MOTIVOS_REPORTE.map((m) => (
            <option key={m.value} value={m.value}>
              {m.label}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Descripción (opcional)" htmlFor={`descripcion-reporte-${centroId}`}>
        <textarea
          id={`descripcion-reporte-${centroId}`}
          className={`${inputClass} h-20 py-2`}
          value={descripcion}
          onChange={(e) => setDescripcion(e.target.value)}
        />
      </Field>

      {error && (
        <p className="rounded-lg bg-accent/10 px-3 py-2 text-sm text-accent-dark">{error}</p>
      )}

      <div className="flex gap-2">
        <button
          type="submit"
          disabled={enviando}
          className="flex h-11 flex-1 items-center justify-center rounded-lg bg-accent text-sm font-semibold text-white transition-colors hover:bg-accent-dark disabled:opacity-50"
        >
          {enviando ? "Enviando..." : "Enviar reporte"}
        </button>
        <button
          type="button"
          onClick={onCancelar}
          className="flex h-11 items-center justify-center rounded-lg px-4 text-sm font-medium text-foreground/60 hover:text-foreground"
        >
          Cancelar
        </button>
      </div>
    </form>
  );
}
