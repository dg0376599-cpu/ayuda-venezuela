"use client";

import { useEffect, useState, type FormEvent } from "react";
import { createClient } from "@/lib/supabase/client";
import { useCentroActivo } from "@/components/dashboard/CentroActivoContext";
import { Field, inputClass } from "@/components/forms/Field";
import { TIPOS_CONSUMO, tipoConsumoInfo } from "@/lib/consumo";
import type { Inventario, PersonaIngresada, RegistroConsumo, TipoConsumo } from "@/types/database";

function formatFecha(iso: string) {
  return new Date(iso).toLocaleString("es-VE", { dateStyle: "short", timeStyle: "short" });
}

export default function RegistroConsumoPage() {
  const { centroActivo } = useCentroActivo();
  const supabase = createClient();

  const aplica = centroActivo.tipo === "hospital" || centroActivo.tipo === "refugio";

  const [personas, setPersonas] = useState<PersonaIngresada[]>([]);
  const [inventarios, setInventarios] = useState<Inventario[]>([]);
  const [registros, setRegistros] = useState<RegistroConsumo[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [personaId, setPersonaId] = useState("");
  const [inventarioId, setInventarioId] = useState("");
  const [cantidad, setCantidad] = useState("");
  const [tipo, setTipo] = useState<TipoConsumo>("comida");
  const [guardando, setGuardando] = useState(false);

  async function cargarTodo() {
    setCargando(true);
    const [personasRes, inventarioRes, registrosRes] = await Promise.all([
      supabase
        .from("personas_ingresadas")
        .select("*")
        .eq("centro_id", centroActivo.id)
        .order("nombre_completo"),
      supabase.from("inventario").select("*").eq("centro_id", centroActivo.id).order("insumo"),
      supabase
        .from("registros_consumo")
        .select("*")
        .eq("centro_id", centroActivo.id)
        .order("registrado_en", { ascending: false }),
    ]);
    const fetchError = personasRes.error || inventarioRes.error || registrosRes.error;
    if (fetchError) {
      setError(fetchError.message);
    } else {
      setPersonas(personasRes.data ?? []);
      setInventarios(inventarioRes.data ?? []);
      setRegistros(registrosRes.data ?? []);
      setError(null);
    }
    setCargando(false);
  }

  // Carga inicial inline (ver nota en otras páginas del dashboard sobre
  // por qué no se usa una función memoizada acá).
  useEffect(() => {
    if (!aplica) return;
    let activo = true;

    (async () => {
      setCargando(true);
      const [personasRes, inventarioRes, registrosRes] = await Promise.all([
        supabase
          .from("personas_ingresadas")
          .select("*")
          .eq("centro_id", centroActivo.id)
          .order("nombre_completo"),
        supabase.from("inventario").select("*").eq("centro_id", centroActivo.id).order("insumo"),
        supabase
          .from("registros_consumo")
          .select("*")
          .eq("centro_id", centroActivo.id)
          .order("registrado_en", { ascending: false }),
      ]);
      if (!activo) return;
      const fetchError = personasRes.error || inventarioRes.error || registrosRes.error;
      if (fetchError) {
        setError(fetchError.message);
      } else {
        setPersonas(personasRes.data ?? []);
        setInventarios(inventarioRes.data ?? []);
        setRegistros(registrosRes.data ?? []);
        setError(null);
      }
      setCargando(false);
    })();

    return () => {
      activo = false;
    };
  }, [supabase, centroActivo.id, aplica]);

  async function handleRegistrar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setGuardando(true);
    setError(null);

    const { error: insertError } = await supabase.from("registros_consumo").insert({
      centro_id: centroActivo.id,
      persona_id: personaId,
      inventario_id: inventarioId,
      cantidad: Number(cantidad),
      tipo,
    });

    setGuardando(false);
    if (insertError) {
      setError(insertError.message);
      return;
    }
    setPersonaId("");
    setInventarioId("");
    setCantidad("");
    setTipo("comida");
    cargarTodo();
  }

  if (!aplica) {
    return (
      <p className="text-foreground/60">
        Esta sección es solo para centros de tipo refugio u hospital.
      </p>
    );
  }

  const personasPorId = new Map(personas.map((p) => [p.id, p]));
  const inventariosPorId = new Map(inventarios.map((i) => [i.id, i]));

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-xl font-bold text-foreground">Registro de consumo</h1>
        <p className="text-foreground/60">
          Registrá qué insumo le diste a una persona ingresada. El inventario se descuenta solo.
        </p>
      </div>

      <form onSubmit={handleRegistrar} className="flex flex-col gap-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Persona" htmlFor="persona-consumo">
            <select
              id="persona-consumo"
              className={inputClass}
              value={personaId}
              onChange={(e) => setPersonaId(e.target.value)}
              required
            >
              <option value="" disabled>
                Elegí una persona
              </option>
              {personas.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nombre_completo}
                </option>
              ))}
            </select>
          </Field>

          <Field label="Insumo" htmlFor="insumo-consumo">
            <select
              id="insumo-consumo"
              className={inputClass}
              value={inventarioId}
              onChange={(e) => setInventarioId(e.target.value)}
              required
            >
              <option value="" disabled>
                Elegí un insumo
              </option>
              {inventarios.map((i) => (
                <option key={i.id} value={i.id}>
                  {i.insumo} (disponible: {i.cantidad ?? 0} {i.unidad ?? ""})
                </option>
              ))}
            </select>
          </Field>

          <Field label="Cantidad" htmlFor="cantidad-consumo">
            <input
              id="cantidad-consumo"
              type="number"
              step="any"
              min="0.01"
              className={inputClass}
              value={cantidad}
              onChange={(e) => setCantidad(e.target.value)}
              required
            />
          </Field>

          <Field label="Tipo" htmlFor="tipo-consumo">
            <select
              id="tipo-consumo"
              className={inputClass}
              value={tipo}
              onChange={(e) => setTipo(e.target.value as TipoConsumo)}
            >
              {TIPOS_CONSUMO.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
          </Field>
        </div>

        {error && (
          <p className="rounded-lg bg-accent/10 px-4 py-3 text-sm text-accent-dark">{error}</p>
        )}

        <button
          type="submit"
          disabled={guardando || personas.length === 0 || inventarios.length === 0}
          className="flex h-12 items-center justify-center rounded-lg bg-accent px-8 font-semibold text-white transition-colors hover:bg-accent-dark disabled:opacity-50 sm:w-fit"
        >
          {guardando ? "Registrando..." : "Registrar consumo"}
        </button>

        {personas.length === 0 && (
          <p className="text-sm text-foreground/60">Todavía no cargaste personas ingresadas.</p>
        )}
        {inventarios.length === 0 && (
          <p className="text-sm text-foreground/60">Todavía no cargaste inventario.</p>
        )}
      </form>

      <div className="flex flex-col gap-3">
        <h2 className="font-semibold text-foreground">Historial de consumo</h2>
        {cargando ? (
          <p className="text-foreground/60">Cargando...</p>
        ) : registros.length === 0 ? (
          <p className="text-foreground/60">Todavía no hay consumo registrado.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {registros.map((r) => {
              const { label, Icono } = tipoConsumoInfo(r.tipo);
              const persona = r.persona_id ? personasPorId.get(r.persona_id) : null;
              const insumo = inventariosPorId.get(r.inventario_id);
              return (
                <li
                  key={r.id}
                  className="flex items-center gap-3 rounded-lg border border-foreground/10 px-4 py-3"
                >
                  <Icono className="h-5 w-5 shrink-0 text-foreground/50" aria-hidden="true" />
                  <div className="flex flex-1 flex-col">
                    <span className="font-medium text-foreground">
                      {persona?.nombre_completo ?? "Persona no especificada"}
                    </span>
                    <span className="text-sm text-foreground/60">
                      {r.cantidad} {insumo?.unidad ?? ""} de {insumo?.insumo ?? "insumo eliminado"} ·{" "}
                      {label}
                    </span>
                  </div>
                  <span className="shrink-0 text-xs text-foreground/50">
                    {formatFecha(r.registrado_en)}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
