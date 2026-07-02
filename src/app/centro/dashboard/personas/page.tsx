"use client";

import { useEffect, useState, type FormEvent } from "react";
import { createClient } from "@/lib/supabase/client";
import { useCentroActivo } from "@/components/dashboard/CentroActivoContext";
import { Field, inputClass, tableActionClass } from "@/components/forms/Field";
import { ESTADOS_PERSONA, estadoInfo } from "@/lib/personas";
import type { PersonaIngresada } from "@/types/database";

function formatFecha(iso: string) {
  return new Date(iso).toLocaleString("es-VE", { dateStyle: "short", timeStyle: "short" });
}

export default function PersonasPage() {
  const { centroActivo } = useCentroActivo();
  const supabase = createClient();

  const aplica = centroActivo.tipo === "hospital" || centroActivo.tipo === "refugio";

  const [items, setItems] = useState<PersonaIngresada[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [nombreCompleto, setNombreCompleto] = useState("");
  const [cedula, setCedula] = useState("");
  const [estado, setEstado] = useState<string>(ESTADOS_PERSONA[0]);
  const [guardandoNuevo, setGuardandoNuevo] = useState(false);

  const [editId, setEditId] = useState<string | null>(null);
  const [editEstado, setEditEstado] = useState("");

  async function cargarPersonas() {
    setCargando(true);
    const { data, error: fetchError } = await supabase
      .from("personas_ingresadas")
      .select("*")
      .eq("centro_id", centroActivo.id)
      .order("created_at", { ascending: false });

    if (fetchError) setError(fetchError.message);
    else {
      setItems(data ?? []);
      setError(null);
    }
    setCargando(false);
  }

  // Carga inicial y cada vez que cambia el centro activo. La lógica de
  // fetch vive inline (no en una función memoizada) para que el linter de
  // react-hooks no la confunda con el patrón "setState directo en efecto".
  useEffect(() => {
    // Si el tipo de centro no aplica, el componente ya devuelve el mensaje
    // "no aplica" antes de llegar a usar `cargando`, así que no hace falta
    // tocar el estado acá.
    if (!aplica) return;

    let activo = true;

    (async () => {
      setCargando(true);
      const { data, error: fetchError } = await supabase
        .from("personas_ingresadas")
        .select("*")
        .eq("centro_id", centroActivo.id)
        .order("created_at", { ascending: false });

      if (!activo) return;
      if (fetchError) setError(fetchError.message);
      else {
        setItems(data ?? []);
        setError(null);
      }
      setCargando(false);
    })();

    return () => {
      activo = false;
    };
  }, [supabase, centroActivo.id, aplica]);

  async function handleAgregar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setGuardandoNuevo(true);
    const { error: insertError } = await supabase.from("personas_ingresadas").insert({
      centro_id: centroActivo.id,
      nombre_completo: nombreCompleto,
      cedula,
      estado,
    });
    setGuardandoNuevo(false);

    if (insertError) {
      setError(insertError.message);
      return;
    }
    setNombreCompleto("");
    setCedula("");
    setEstado(ESTADOS_PERSONA[0]);
    cargarPersonas();
  }

  async function handleGuardarEstado(id: string) {
    const { error: updateError } = await supabase
      .from("personas_ingresadas")
      .update({ estado: editEstado })
      .eq("id", id);

    if (updateError) {
      setError(updateError.message);
      return;
    }
    setEditId(null);
    cargarPersonas();
  }

  if (!aplica) {
    return (
      <p className="text-foreground/60">
        Esta sección es solo para centros de tipo refugio u hospital.
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-xl font-bold text-foreground">Personas ingresadas</h1>
        <p className="text-foreground/60">
          Esta información es privada: nunca se muestra como lista pública. Los donantes solo
          pueden buscar a una persona puntual por nombre y cédula exactos.
        </p>
      </div>

      <form onSubmit={handleAgregar} className="flex flex-col gap-4 sm:flex-row sm:items-end">
        <div className="flex-1">
          <Field label="Nombre completo" htmlFor="nombre-persona">
            <input
              id="nombre-persona"
              className={inputClass}
              value={nombreCompleto}
              onChange={(e) => setNombreCompleto(e.target.value)}
              required
            />
          </Field>
        </div>
        <div className="w-full sm:w-48">
          <Field label="Cédula" htmlFor="cedula-persona">
            <input
              id="cedula-persona"
              className={inputClass}
              value={cedula}
              onChange={(e) => setCedula(e.target.value)}
              required
            />
          </Field>
        </div>
        <div className="w-full sm:w-44">
          <Field label="Estado" htmlFor="estado-persona">
            <select
              id="estado-persona"
              className={inputClass}
              value={estado}
              onChange={(e) => setEstado(e.target.value)}
            >
              {ESTADOS_PERSONA.map((e) => (
                <option key={e} value={e}>
                  {estadoInfo(e).label}
                </option>
              ))}
            </select>
          </Field>
        </div>
        <button
          type="submit"
          disabled={guardandoNuevo}
          className="flex h-12 items-center justify-center rounded-lg bg-accent px-5 font-semibold text-white transition-colors hover:bg-accent-dark disabled:opacity-50"
        >
          Agregar
        </button>
      </form>

      {error && (
        <p className="rounded-lg bg-accent/10 px-4 py-3 text-sm text-accent-dark">{error}</p>
      )}

      {cargando ? (
        <p className="text-foreground/60">Cargando...</p>
      ) : items.length === 0 ? (
        <p className="text-foreground/60">Todavía no cargaste personas ingresadas.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-foreground/10 text-foreground/60">
                <th className="py-2 pr-4 font-medium">Nombre completo</th>
                <th className="py-2 pr-4 font-medium">Cédula</th>
                <th className="py-2 pr-4 font-medium">Estado</th>
                <th className="py-2 pr-4 font-medium">Fecha de ingreso</th>
                <th className="py-2 font-medium">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {items.map((p) => (
                <tr key={p.id} className="border-b border-foreground/5">
                  <td className="py-3 pr-4 text-foreground">{p.nombre_completo}</td>
                  <td className="py-3 pr-4 text-foreground/70">{p.cedula}</td>
                  <td className="py-3 pr-4">
                    {editId === p.id ? (
                      <select
                        autoFocus
                        className={`${inputClass} h-9`}
                        value={editEstado}
                        onChange={(e) => setEditEstado(e.target.value)}
                      >
                        {ESTADOS_PERSONA.map((e) => (
                          <option key={e} value={e}>
                            {estadoInfo(e).label}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${estadoInfo(p.estado).className}`}
                      >
                        {estadoInfo(p.estado).label}
                      </span>
                    )}
                  </td>
                  <td className="py-3 pr-4 text-foreground/60">{formatFecha(p.created_at)}</td>
                  <td className="py-3">
                    {editId === p.id ? (
                      <div className="flex gap-3">
                        <button
                          onClick={() => handleGuardarEstado(p.id)}
                          className={`${tableActionClass} font-medium text-accent`}
                        >
                          Guardar
                        </button>
                        <button
                          onClick={() => setEditId(null)}
                          className={`${tableActionClass} text-foreground/60`}
                        >
                          Cancelar
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => {
                          setEditId(p.id);
                          setEditEstado(p.estado ?? ESTADOS_PERSONA[0]);
                        }}
                        className={`${tableActionClass} font-medium text-foreground/70 hover:text-foreground`}
                      >
                        Editar estado
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
