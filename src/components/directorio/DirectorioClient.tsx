"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { createClient } from "@/lib/supabase/client";
import { aplicarCambioRealtime } from "@/lib/realtime";
import { TIPOS_CENTRO } from "@/lib/centros";
import { CATEGORIAS_INSUMO } from "@/lib/categorias";
import { distanciaKm } from "@/lib/geo";
import { inputClass } from "@/components/forms/Field";
import CentroCard from "./CentroCard";
import type { Centro, Necesidad, TipoCentro } from "@/types/database";

const MapaDirectorio = dynamic(() => import("@/components/mapa/MapaDirectorio"), {
  ssr: false,
  loading: () => <div className="h-full min-h-64 w-full animate-pulse rounded-lg bg-foreground/10" />,
});

// Lee el breakpoint "sm" de Tailwind como un external store, en vez de
// setState dentro de un efecto: evita el mismatch de hidratación (el
// servidor no sabe el tamaño de pantalla) y se re-evalúa solo si la
// persona rota el celular o redimensiona la ventana.
function suscribirseAEscritorio(callback: () => void) {
  const mql = window.matchMedia("(min-width: 640px)");
  mql.addEventListener("change", callback);
  return () => mql.removeEventListener("change", callback);
}
function leerEsEscritorio() {
  return window.matchMedia("(min-width: 640px)").matches;
}
function leerEsEscritorioServidor() {
  return false;
}

export default function DirectorioClient({
  centrosIniciales,
  necesidadesIniciales,
}: {
  centrosIniciales: Centro[];
  necesidadesIniciales: Necesidad[];
}) {
  const supabase = useMemo(() => createClient(), []);

  const [centros] = useState(centrosIniciales);
  const [necesidades, setNecesidades] = useState(necesidadesIniciales);

  const [busqueda, setBusqueda] = useState("");
  const [filtroTipo, setFiltroTipo] = useState<TipoCentro | "todos">("todos");
  const [filtroMunicipio, setFiltroMunicipio] = useState("todos");
  const [filtroInsumo, setFiltroInsumo] = useState("todos");
  const [filtroTalla, setFiltroTalla] = useState("todas");

  const [ubicacionUsuario, setUbicacionUsuario] = useState<{ lat: number; lng: number } | null>(
    null,
  );
  const [buscandoUbicacion, setBuscandoUbicacion] = useState(false);
  const [errorUbicacion, setErrorUbicacion] = useState<string | null>(null);

  function handleUsarUbicacion() {
    if (ubicacionUsuario) {
      setUbicacionUsuario(null);
      return;
    }
    if (!navigator.geolocation) {
      setErrorUbicacion("Tu navegador no soporta geolocalización.");
      return;
    }
    setBuscandoUbicacion(true);
    setErrorUbicacion(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUbicacionUsuario({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setBuscandoUbicacion(false);
        // En mobile el mapa arranca colapsado: si no lo abrimos, el
        // centrado y zoom hacia la ubicación del usuario queda invisible.
        setMapaAbiertoEnMobile(true);
      },
      () => {
        setErrorUbicacion("No pudimos acceder a tu ubicación. Revisá los permisos del navegador.");
        setBuscandoUbicacion(false);
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }

  // En mobile el mapa arranca colapsado (ni siquiera se monta) para no
  // gastar datos en tiles de OpenStreetMap si la persona solo necesita
  // mirar la lista. En pantallas grandes se muestra siempre.
  const esEscritorio = useSyncExternalStore(
    suscribirseAEscritorio,
    leerEsEscritorio,
    leerEsEscritorioServidor,
  );
  const [mapaAbiertoEnMobile, setMapaAbiertoEnMobile] = useState(false);
  const mapaAbierto = esEscritorio || mapaAbiertoEnMobile;

  // Realtime: la lista pública se actualiza sola cuando un centro cambia
  // sus necesidades urgentes, sin recargar la página.
  useEffect(() => {
    const channel = supabase
      .channel("directorio-realtime")
      .on<Necesidad>(
        "postgres_changes",
        { event: "*", schema: "public", table: "necesidades" },
        (payload) => setNecesidades((prev) => aplicarCambioRealtime(prev, payload)),
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "inventario" },
        () => {
          // El directorio no muestra inventario todavía (solo necesidades
          // urgentes), así que no hay nada que actualizar acá por ahora.
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [supabase]);

  const necesidadesPorCentro = useMemo(() => {
    const mapa = new Map<string, Necesidad[]>();
    for (const n of necesidades) {
      const lista = mapa.get(n.centro_id) ?? [];
      lista.push(n);
      mapa.set(n.centro_id, lista);
    }
    return mapa;
  }, [necesidades]);

  const municipios = useMemo(
    () =>
      Array.from(
        new Set(centros.map((c) => c.municipio).filter((m): m is string => Boolean(m))),
      ).sort((a, b) => a.localeCompare(b)),
    [centros],
  );

  const insumos = useMemo(
    () => Array.from(new Set(necesidades.map((n) => n.insumo))).sort((a, b) => a.localeCompare(b)),
    [necesidades],
  );

  const tallasDisponibles = useMemo(
    () =>
      Array.from(
        new Set(
          necesidades
            .filter((n) => n.categoria === "ropa_infantil" && n.talla_rango_edad)
            .map((n) => n.talla_rango_edad as string),
        ),
      ).sort((a, b) => a.localeCompare(b)),
    [necesidades],
  );

  const distanciasPorCentro = useMemo(() => {
    if (!ubicacionUsuario) return null;
    const mapa = new Map<string, number>();
    for (const c of centros) {
      if (c.lat != null && c.lng != null) {
        mapa.set(c.id, distanciaKm(ubicacionUsuario.lat, ubicacionUsuario.lng, c.lat, c.lng));
      }
    }
    return mapa;
  }, [centros, ubicacionUsuario]);

  const centrosFiltrados = useMemo(() => {
    const busquedaNormalizada = busqueda.trim().toLowerCase();
    const filtrados = centros.filter((c) => {
      if (filtroTipo !== "todos" && c.tipo !== filtroTipo) return false;
      if (filtroMunicipio !== "todos" && c.municipio !== filtroMunicipio) return false;
      if (filtroInsumo !== "todos") {
        const necesidadesCentro = necesidadesPorCentro.get(c.id) ?? [];
        if (filtroInsumo.startsWith("categoria:")) {
          const categoria = filtroInsumo.slice("categoria:".length);
          const coincide = necesidadesCentro.some(
            (n) =>
              n.categoria === categoria &&
              (filtroTalla === "todas" || n.talla_rango_edad === filtroTalla),
          );
          if (!coincide) return false;
        } else if (!necesidadesCentro.some((n) => n.insumo === filtroInsumo)) {
          return false;
        }
      }
      if (busquedaNormalizada && !c.nombre.toLowerCase().includes(busquedaNormalizada)) return false;
      return true;
    });

    if (!distanciasPorCentro) return filtrados;

    // Los centros sin ubicación cargada quedan al final, no rompen el orden.
    return [...filtrados].sort((a, b) => {
      const da = distanciasPorCentro.get(a.id) ?? Infinity;
      const db = distanciasPorCentro.get(b.id) ?? Infinity;
      return da - db;
    });
  }, [
    centros,
    filtroTipo,
    filtroMunicipio,
    filtroInsumo,
    filtroTalla,
    busqueda,
    necesidadesPorCentro,
    distanciasPorCentro,
  ]);

  function alternarMapa() {
    setMapaAbiertoEnMobile((v) => !v);
  }

  return (
    <div className="flex flex-col gap-6 px-4 py-6 sm:px-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-bold text-foreground">Directorio de ayuda</h1>
        <p className="text-foreground/60">
          {centrosFiltrados.length} de {centros.length} centros
        </p>
      </div>

      <Link
        href="/directorio/buscar-persona"
        className="flex items-center justify-between gap-3 rounded-xl border-2 border-accent/30 bg-accent/5 px-4 py-3 text-sm font-semibold text-accent transition-colors hover:bg-accent/10"
      >
        <span>¿Buscás a alguien que fue trasladado a un refugio u hospital?</span>
        <span aria-hidden="true">→</span>
      </Link>

      <div className="flex flex-col gap-2">
        <button
          onClick={handleUsarUbicacion}
          disabled={buscandoUbicacion}
          className="flex h-11 w-fit items-center justify-center gap-2 rounded-lg border-2 border-foreground/20 px-4 text-sm font-semibold text-foreground transition-colors hover:bg-foreground/5 disabled:opacity-50"
        >
          {buscandoUbicacion
            ? "Buscando tu ubicación..."
            : ubicacionUsuario
              ? "Ordenado por cercanía (tocá para quitar)"
              : "Usar mi ubicación"}
        </button>
        {errorUbicacion && <p className="text-sm text-accent-dark">{errorUbicacion}</p>}
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
        <input
          type="search"
          placeholder="Buscar por nombre del centro..."
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
          className={`${inputClass} sm:max-w-xs`}
          aria-label="Buscar por nombre"
        />
        <select
          value={filtroTipo}
          onChange={(e) => setFiltroTipo(e.target.value as TipoCentro | "todos")}
          className={`${inputClass} sm:w-48`}
          aria-label="Filtrar por tipo"
        >
          <option value="todos">Todos los tipos</option>
          {TIPOS_CENTRO.map((t) => (
            <option key={t.value} value={t.value}>
              {t.label}
            </option>
          ))}
        </select>
        <select
          value={filtroMunicipio}
          onChange={(e) => setFiltroMunicipio(e.target.value)}
          className={`${inputClass} sm:w-48`}
          aria-label="Filtrar por municipio"
        >
          <option value="todos">Todos los municipios</option>
          {municipios.map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </select>
        <select
          value={filtroInsumo}
          onChange={(e) => {
            setFiltroInsumo(e.target.value);
            setFiltroTalla("todas");
          }}
          className={`${inputClass} sm:w-48`}
          aria-label="Filtrar por insumo o categoría"
        >
          <option value="todos">Cualquier insumo</option>
          {insumos.length > 0 && (
            <optgroup label="Insumos">
              {insumos.map((i) => (
                <option key={i} value={i}>
                  {i}
                </option>
              ))}
            </optgroup>
          )}
          <optgroup label="Categorías">
            {CATEGORIAS_INSUMO.map((c) => (
              <option key={c.value} value={`categoria:${c.value}`}>
                {c.label}
              </option>
            ))}
          </optgroup>
        </select>
        {filtroInsumo === "categoria:ropa_infantil" && tallasDisponibles.length > 0 && (
          <select
            value={filtroTalla}
            onChange={(e) => setFiltroTalla(e.target.value)}
            className={`${inputClass} sm:w-48`}
            aria-label="Filtrar por talla o rango de edad"
          >
            <option value="todas">Cualquier talla</option>
            {tallasDisponibles.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        )}
      </div>

      <button
        onClick={alternarMapa}
        className="flex h-11 items-center justify-center rounded-lg border-2 border-foreground/20 px-4 text-sm font-semibold text-foreground transition-colors hover:bg-foreground/5 sm:hidden"
      >
        {mapaAbierto ? "Ocultar mapa" : "Ver mapa"}
      </button>

      <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
        <div
          className={`${mapaAbierto ? "block" : "hidden"} h-72 w-full shrink-0 sm:block lg:sticky lg:top-6 lg:h-[70vh] lg:w-95`}
        >
          {mapaAbierto && (
            <MapaDirectorio
              centros={centrosFiltrados}
              necesidadesPorCentro={necesidadesPorCentro}
              ubicacionUsuario={ubicacionUsuario}
            />
          )}
        </div>

        <div className="flex flex-1 flex-col gap-4">
          {centrosFiltrados.length === 0 ? (
            <p className="text-foreground/60">No encontramos centros con esos filtros.</p>
          ) : (
            centrosFiltrados.map((c) => (
              <CentroCard
                key={c.id}
                centro={c}
                necesidades={necesidadesPorCentro.get(c.id) ?? []}
                distanciaKm={distanciasPorCentro?.get(c.id) ?? null}
              />
            ))
          )}
        </div>
      </div>
    </div>
  );
}
