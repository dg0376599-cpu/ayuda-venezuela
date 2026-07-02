"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { createClient } from "@/lib/supabase/client";
import { Field, inputClass, primaryButtonClass } from "@/components/forms/Field";
import { TIPOS_CENTRO, formatearTelefonoWhatsApp } from "@/lib/centros";
import { estadoInfo } from "@/lib/personas";
import type { BuscarPersonaResult } from "@/types/database";

export default function BuscarPersonaPage() {
  const supabase = createClient();

  const [nombre, setNombre] = useState("");
  const [cedula, setCedula] = useState("");
  const [buscando, setBuscando] = useState(false);
  const [buscado, setBuscado] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resultado, setResultado] = useState<BuscarPersonaResult | null>(null);

  async function handleBuscar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBuscando(true);
    setError(null);
    setResultado(null);

    // Único acceso permitido a datos de personas ingresadas desde una
    // página pública: la función buscar_persona() hace el match exacto
    // del lado del servidor (security definer) y no expone la tabla.
    // Este archivo NUNCA debe hacer supabase.from("personas_ingresadas").
    const { data, error: rpcError } = await supabase.rpc("buscar_persona", {
      p_nombre: nombre,
      p_cedula: cedula,
    });

    setBuscando(false);
    setBuscado(true);

    if (rpcError) {
      setError(rpcError.message);
      return;
    }
    setResultado(data?.[0] ?? null);
  }

  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-8 px-6 py-12">
      <div className="flex flex-col gap-2">
        <Link href="/directorio" className="text-sm text-foreground/60 hover:text-foreground">
          ← Volver al directorio
        </Link>
        <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          Buscar persona ingresada
        </h1>
        <p className="text-foreground/70">
          Escribí el nombre completo y la cédula exactos. Si coinciden con un registro te mostramos
          en qué centro está y su estado. No es posible ver una lista de personas: solo búsquedas
          puntuales, una por una.
        </p>
      </div>

      <form onSubmit={handleBuscar} className="flex flex-col gap-5">
        <Field label="Nombre completo" htmlFor="nombre">
          <input
            id="nombre"
            className={inputClass}
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            required
          />
        </Field>

        <Field label="Cédula" htmlFor="cedula">
          <input
            id="cedula"
            className={inputClass}
            value={cedula}
            onChange={(e) => setCedula(e.target.value)}
            required
          />
        </Field>

        {error && (
          <p className="rounded-lg bg-accent/10 px-4 py-3 text-sm text-accent-dark">{error}</p>
        )}

        <button type="submit" disabled={buscando} className={primaryButtonClass}>
          {buscando ? "Buscando..." : "Buscar"}
        </button>
      </form>

      {buscado && !error && (
        resultado ? (
          <div className="flex flex-col gap-4 rounded-xl border border-foreground/10 p-5">
            <p className="text-sm font-semibold uppercase tracking-wide text-accent">
              Encontramos a esta persona
            </p>

            <div>
              <p className="text-sm text-foreground/60">Estado</p>
              <span
                className={`inline-block rounded-full px-3 py-1 text-sm font-semibold ${estadoInfo(resultado.estado).className}`}
              >
                {estadoInfo(resultado.estado).label}
              </span>
            </div>

            <div>
              <p className="text-sm text-foreground/60">Centro</p>
              <p className="font-semibold text-foreground">{resultado.centro_nombre}</p>
              <p className="text-sm text-foreground/70">
                {TIPOS_CENTRO.find((t) => t.value === resultado.centro_tipo)?.label}
                {resultado.centro_direccion ? ` · ${resultado.centro_direccion}` : ""}
                {resultado.centro_municipio ? `, ${resultado.centro_municipio}` : ""}
              </p>
            </div>

            {resultado.centro_telefono && (
              <a
                href={`https://wa.me/${formatearTelefonoWhatsApp(resultado.centro_telefono)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex h-11 items-center justify-center rounded-lg bg-green-600 text-sm font-semibold text-white transition-colors hover:bg-green-700"
              >
                Escribir al centro por WhatsApp
              </a>
            )}
          </div>
        ) : (
          <p className="rounded-lg bg-foreground/5 px-4 py-3 text-sm text-foreground/70">
            No encontramos a esa persona con esos datos exactos. Verificá que el nombre completo y
            la cédula estén bien escritos.
          </p>
        )
      )}
    </main>
  );
}
