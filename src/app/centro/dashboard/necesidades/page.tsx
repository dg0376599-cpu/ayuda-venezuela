"use client";

import { useEffect, useState, type FormEvent } from "react";
import { createClient } from "@/lib/supabase/client";
import { useCentroActivo } from "@/components/dashboard/CentroActivoContext";
import { Field, inputClass, tableActionClass } from "@/components/forms/Field";
import { URGENCIAS_ORDEN, URGENCIA_INFO } from "@/lib/centros";
import { CATEGORIAS_INSUMO, TALLAS_RANGO_EDAD, categoriaLabel } from "@/lib/categorias";
import type { CategoriaInsumo, Necesidad, TallaRangoEdad, Urgencia } from "@/types/database";

export default function NecesidadesPage() {
  const { centroActivo } = useCentroActivo();
  const supabase = createClient();

  const [items, setItems] = useState<Necesidad[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [insumo, setInsumo] = useState("");
  const [urgencia, setUrgencia] = useState<Urgencia>("alta");
  const [categoria, setCategoria] = useState<CategoriaInsumo | "">("");
  const [tallaRangoEdad, setTallaRangoEdad] = useState<TallaRangoEdad | "">("");
  const [guardando, setGuardando] = useState(false);

  async function cargar() {
    setCargando(true);
    const { data, error: fetchError } = await supabase
      .from("necesidades")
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
    let activo = true;

    (async () => {
      setCargando(true);
      const { data, error: fetchError } = await supabase
        .from("necesidades")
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
  }, [supabase, centroActivo.id]);

  async function handleAgregar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setGuardando(true);
    const { error: insertError } = await supabase.from("necesidades").insert({
      centro_id: centroActivo.id,
      insumo,
      urgencia,
      categoria: categoria || null,
      talla_rango_edad: categoria === "ropa_infantil" && tallaRangoEdad ? tallaRangoEdad : null,
    });
    setGuardando(false);

    if (insertError) {
      setError(insertError.message);
      return;
    }
    setInsumo("");
    setUrgencia("alta");
    setCategoria("");
    setTallaRangoEdad("");
    cargar();
  }

  async function handleEliminar(id: string) {
    const { error: deleteError } = await supabase.from("necesidades").delete().eq("id", id);
    if (deleteError) {
      setError(deleteError.message);
      return;
    }
    cargar();
  }

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-xl font-bold text-foreground">Necesidades urgentes</h1>
        <p className="text-foreground/60">
          Esto se destaca en el directorio público para que los donantes sepan qué te falta.
        </p>
      </div>

      <form onSubmit={handleAgregar} className="flex flex-col gap-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="Insumo" htmlFor="insumo-necesidad">
            <input
              id="insumo-necesidad"
              className={inputClass}
              value={insumo}
              onChange={(e) => setInsumo(e.target.value)}
              required
            />
          </Field>

          <Field label="Urgencia" htmlFor="urgencia">
            <select
              id="urgencia"
              className={inputClass}
              value={urgencia}
              onChange={(e) => setUrgencia(e.target.value as Urgencia)}
            >
              {URGENCIAS_ORDEN.map((u) => (
                <option key={u} value={u}>
                  {URGENCIA_INFO[u].label}
                </option>
              ))}
            </select>
          </Field>

          <Field label="Categoría (opcional)" htmlFor="categoria-necesidad">
            <select
              id="categoria-necesidad"
              className={inputClass}
              value={categoria}
              onChange={(e) => setCategoria(e.target.value as CategoriaInsumo | "")}
            >
              <option value="">General</option>
              {CATEGORIAS_INSUMO.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </Field>

          {categoria === "ropa_infantil" && (
            <Field label="Talla / rango de edad" htmlFor="talla-necesidad">
              <select
                id="talla-necesidad"
                className={inputClass}
                value={tallaRangoEdad}
                onChange={(e) => setTallaRangoEdad(e.target.value as TallaRangoEdad | "")}
                required
              >
                <option value="" disabled>
                  Elegí una talla
                </option>
                {TALLAS_RANGO_EDAD.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </Field>
          )}
        </div>

        <button
          type="submit"
          disabled={guardando}
          className="flex h-12 items-center justify-center rounded-lg bg-accent px-8 font-semibold text-white transition-colors hover:bg-accent-dark disabled:opacity-50 sm:w-fit"
        >
          {guardando ? "Agregando..." : "Agregar"}
        </button>
      </form>

      {error && (
        <p className="rounded-lg bg-accent/10 px-4 py-3 text-sm text-accent-dark">{error}</p>
      )}

      {cargando ? (
        <p className="text-foreground/60">Cargando...</p>
      ) : items.length === 0 ? (
        <p className="text-foreground/60">No tenés necesidades urgentes cargadas.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {items.map((item) => {
            const u = URGENCIA_INFO[item.urgencia];
            return (
              <li
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-foreground/10 px-4 py-3"
              >
                <div className="flex flex-wrap items-center gap-3">
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-wide ${u.className}`}
                  >
                    {u.label}
                  </span>
                  <span className="font-medium text-foreground">{item.insumo}</span>
                  {item.categoria && (
                    <span className="rounded-full bg-foreground/10 px-2 py-0.5 text-xs font-medium text-foreground/60">
                      {categoriaLabel(item.categoria)}
                      {item.talla_rango_edad ? ` · ${item.talla_rango_edad}` : ""}
                    </span>
                  )}
                </div>
                <button
                  onClick={() => handleEliminar(item.id)}
                  className={`${tableActionClass} text-sm font-medium text-accent-dark`}
                >
                  Eliminar
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
