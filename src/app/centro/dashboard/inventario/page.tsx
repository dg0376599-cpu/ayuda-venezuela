"use client";

import { useEffect, useState, type FormEvent } from "react";
import { createClient } from "@/lib/supabase/client";
import { useCentroActivo } from "@/components/dashboard/CentroActivoContext";
import { AlertTriangle } from "lucide-react";
import { Field, inputClass, tableActionClass } from "@/components/forms/Field";
import { CATEGORIAS_INSUMO, TALLAS_RANGO_EDAD, categoriaLabel } from "@/lib/categorias";
import type { CategoriaInsumo, Inventario, TallaRangoEdad } from "@/types/database";

function formatFecha(iso: string) {
  return new Date(iso).toLocaleString("es-VE", { dateStyle: "short", timeStyle: "short" });
}

export default function InventarioPage() {
  const { centroActivo } = useCentroActivo();
  const supabase = createClient();

  const [items, setItems] = useState<Inventario[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [insumo, setInsumo] = useState("");
  const [cantidad, setCantidad] = useState("");
  const [unidad, setUnidad] = useState("");
  const [categoria, setCategoria] = useState<CategoriaInsumo | "">("");
  const [tallaRangoEdad, setTallaRangoEdad] = useState<TallaRangoEdad | "">("");
  const [guardandoNuevo, setGuardandoNuevo] = useState(false);

  const [editId, setEditId] = useState<string | null>(null);
  const [editCantidad, setEditCantidad] = useState("");

  async function cargarInventario() {
    setCargando(true);
    const { data, error: fetchError } = await supabase
      .from("inventario")
      .select("*")
      .eq("centro_id", centroActivo.id)
      .order("insumo", { ascending: true });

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
        .from("inventario")
        .select("*")
        .eq("centro_id", centroActivo.id)
        .order("insumo", { ascending: true });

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
    setGuardandoNuevo(true);
    const { error: insertError } = await supabase.from("inventario").insert({
      centro_id: centroActivo.id,
      insumo,
      cantidad: cantidad ? Number(cantidad) : null,
      unidad: unidad || null,
      categoria: categoria || null,
      talla_rango_edad: categoria === "ropa_infantil" && tallaRangoEdad ? tallaRangoEdad : null,
    });
    setGuardandoNuevo(false);

    if (insertError) {
      setError(insertError.message);
      return;
    }
    setInsumo("");
    setCantidad("");
    setUnidad("");
    setCategoria("");
    setTallaRangoEdad("");
    cargarInventario();
  }

  async function handleGuardarCantidad(id: string) {
    const { error: updateError } = await supabase
      .from("inventario")
      .update({ cantidad: editCantidad ? Number(editCantidad) : null })
      .eq("id", id);

    if (updateError) {
      setError(updateError.message);
      return;
    }
    setEditId(null);
    cargarInventario();
  }

  async function handleEliminar(id: string) {
    const { error: deleteError } = await supabase.from("inventario").delete().eq("id", id);
    if (deleteError) {
      setError(deleteError.message);
      return;
    }
    cargarInventario();
  }

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-xl font-bold text-foreground">Inventario</h1>
        <p className="text-foreground/60">Insumos disponibles en {centroActivo.nombre}.</p>
      </div>

      <form onSubmit={handleAgregar} className="flex flex-col gap-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="Insumo" htmlFor="insumo">
            <input
              id="insumo"
              className={inputClass}
              value={insumo}
              onChange={(e) => setInsumo(e.target.value)}
              required
            />
          </Field>
          <Field label="Cantidad" htmlFor="cantidad">
            <input
              id="cantidad"
              type="number"
              step="any"
              className={inputClass}
              value={cantidad}
              onChange={(e) => setCantidad(e.target.value)}
            />
          </Field>
          <Field label="Unidad" htmlFor="unidad">
            <input
              id="unidad"
              placeholder="kg, cajas..."
              className={inputClass}
              value={unidad}
              onChange={(e) => setUnidad(e.target.value)}
            />
          </Field>
          <Field label="Categoría (opcional)" htmlFor="categoria">
            <select
              id="categoria"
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
            <Field label="Talla / rango de edad" htmlFor="talla">
              <select
                id="talla"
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
          disabled={guardandoNuevo}
          className="flex h-12 items-center justify-center rounded-lg bg-accent px-8 font-semibold text-white transition-colors hover:bg-accent-dark disabled:opacity-50 sm:w-fit"
        >
          {guardandoNuevo ? "Agregando..." : "Agregar"}
        </button>
      </form>

      {error && (
        <p className="rounded-lg bg-accent/10 px-4 py-3 text-sm text-accent-dark">{error}</p>
      )}

      {cargando ? (
        <p className="text-foreground/60">Cargando...</p>
      ) : items.length === 0 ? (
        <p className="text-foreground/60">Todavía no cargaste insumos.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[480px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-foreground/10 text-foreground/60">
                <th className="py-2 pr-4 font-medium">Insumo</th>
                <th className="py-2 pr-4 font-medium">Cantidad</th>
                <th className="py-2 pr-4 font-medium">Unidad</th>
                <th className="py-2 pr-4 font-medium">Última actualización</th>
                <th className="py-2 font-medium">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => {
                const sinStock = item.cantidad != null && item.cantidad <= 0;
                return (
                <tr
                  key={item.id}
                  className={`border-b border-foreground/5 ${sinStock ? "bg-accent/5" : ""}`}
                >
                  <td className="py-3 pr-4">
                    <span className="flex items-center gap-2">
                      {sinStock && (
                        <AlertTriangle
                          className="h-4 w-4 shrink-0 text-accent"
                          aria-label="Sin stock"
                        />
                      )}
                      <span className={sinStock ? "font-medium text-accent-dark" : "text-foreground"}>
                        {item.insumo}
                      </span>
                      {item.categoria && (
                        <span className="rounded-full bg-foreground/10 px-2 py-0.5 text-xs font-medium text-foreground/60">
                          {categoriaLabel(item.categoria)}
                          {item.talla_rango_edad ? ` · ${item.talla_rango_edad}` : ""}
                        </span>
                      )}
                    </span>
                  </td>
                  <td className="py-3 pr-4">
                    {editId === item.id ? (
                      <input
                        type="number"
                        step="any"
                        autoFocus
                        className={`${inputClass} h-9 w-24`}
                        value={editCantidad}
                        onChange={(e) => setEditCantidad(e.target.value)}
                      />
                    ) : (
                      <span className={sinStock ? "font-semibold text-accent-dark" : undefined}>
                        {item.cantidad ?? "—"}
                      </span>
                    )}
                  </td>
                  <td className="py-3 pr-4 text-foreground/70">{item.unidad || "—"}</td>
                  <td className="py-3 pr-4 text-foreground/60">{formatFecha(item.updated_at)}</td>
                  <td className="py-3">
                    {editId === item.id ? (
                      <div className="flex gap-3">
                        <button
                          onClick={() => handleGuardarCantidad(item.id)}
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
                      <div className="flex gap-3">
                        <button
                          onClick={() => {
                            setEditId(item.id);
                            setEditCantidad(item.cantidad?.toString() ?? "");
                          }}
                          className={`${tableActionClass} font-medium text-foreground/70 hover:text-foreground`}
                        >
                          Editar
                        </button>
                        <button
                          onClick={() => handleEliminar(item.id)}
                          className={`${tableActionClass} font-medium text-accent-dark`}
                        >
                          Eliminar
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
