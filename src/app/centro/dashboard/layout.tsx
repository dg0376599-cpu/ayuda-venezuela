"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { createClient } from "@/lib/supabase/client";
import { CentroActivoProvider } from "@/components/dashboard/CentroActivoContext";
import type { Centro } from "@/types/database";

const TABS_BASE = [
  { href: "/centro/dashboard", label: "Perfil" },
  { href: "/centro/dashboard/inventario", label: "Inventario" },
  { href: "/centro/dashboard/necesidades", label: "Necesidades urgentes" },
  { href: "/centro/dashboard/avisos", label: "Avisos de llegada" },
];

const TAB_PERSONAS = { href: "/centro/dashboard/personas", label: "Personas ingresadas" };
const TAB_CONSUMO = { href: "/centro/dashboard/consumo", label: "Registro de consumo" };

const CENTRO_ACTIVO_STORAGE_KEY = "centro_activo_id";

export default function DashboardLayout({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const supabase = useMemo(() => createClient(), []);

  const [centros, setCentros] = useState<Centro[] | null>(null);
  const [centroActivoId, setCentroActivoIdState] = useState<string | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Carga inicial: confirma sesión y trae los centros propios + aquellos
  // donde el usuario es colaborador ya aceptado.
  useEffect(() => {
    let activo = true;

    (async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        router.replace("/centro/login");
        return;
      }

      const [propiosRes, colaboracionesRes] = await Promise.all([
        supabase.from("centros").select("*").eq("user_id", user.id),
        supabase
          .from("colaboradores_centro")
          .select("centro_id")
          .eq("user_id", user.id)
          .eq("aceptado", true),
      ]);

      if (!activo) return;

      if (propiosRes.error || colaboracionesRes.error) {
        setError(
          (propiosRes.error ?? colaboracionesRes.error)?.message ??
            "No pudimos cargar tus centros.",
        );
        return;
      }

      let data = propiosRes.data ?? [];
      const idsColaborador = (colaboracionesRes.data ?? [])
        .map((c) => c.centro_id)
        .filter((id) => !data.some((c) => c.id === id));

      if (idsColaborador.length > 0) {
        const { data: centrosColaborador, error: errorColaborador } = await supabase
          .from("centros")
          .select("*")
          .in("id", idsColaborador);

        if (!activo) return;
        if (errorColaborador) {
          setError(errorColaborador.message);
          return;
        }
        data = [...data, ...(centrosColaborador ?? [])];
      }

      data.sort((a, b) => a.created_at.localeCompare(b.created_at));

      if (data.length === 0) {
        setError("No encontramos ningún centro asociado a tu cuenta.");
        return;
      }

      const guardado = window.localStorage.getItem(CENTRO_ACTIVO_STORAGE_KEY);
      const inicial = data.find((c) => c.id === guardado)?.id ?? data[0].id;

      setUserId(user.id);
      setCentros(data);
      setCentroActivoIdState(inicial);
    })();

    return () => {
      activo = false;
    };
  }, [router, supabase]);

  // Si la sesión se cierra o expira (en esta pestaña u otra), saca del dashboard.
  useEffect(() => {
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session) router.replace("/centro/login");
    });
    return () => listener.subscription.unsubscribe();
  }, [router, supabase]);

  // La barra de tabs puede scrollear horizontalmente en mobile (Perfil,
  // Inventario, Necesidades, Avisos, Personas no entran todos en 390px).
  // Sin esto, entrar directo a un tab que quedó "afuera" no muestra cuál
  // está activo hasta que el usuario scrollea la barra a mano.
  const tabRefs = useRef<Record<string, HTMLAnchorElement | null>>({});
  useEffect(() => {
    // centroActivoId en las deps: hasta que no termina de cargar, la nav
    // real (con las refs) todavía ni se montó (se ve "Cargando...").
    tabRefs.current[pathname]?.scrollIntoView({ inline: "center", block: "nearest" });
  }, [pathname, centroActivoId]);

  function setCentroActivoId(id: string) {
    setCentroActivoIdState(id);
    window.localStorage.setItem(CENTRO_ACTIVO_STORAGE_KEY, id);
  }

  function actualizarCentroActivo(cambios: Partial<Centro>) {
    setCentros((prev) =>
      prev ? prev.map((c) => (c.id === centroActivoId ? { ...c, ...cambios } : c)) : prev,
    );
  }

  async function handleLogout() {
    // No navegamos acá: el listener de onAuthStateChange de arriba ya
    // redirige a /centro/login en cuanto la sesión se pierde. Si además
    // navegáramos desde acá, las dos navegaciones compiten entre sí y el
    // router termina sin aplicar ninguna.
    const { error: signOutError } = await supabase.auth.signOut();
    if (signOutError) console.error("Error al cerrar sesión:", signOutError);
  }

  if (error) {
    return (
      <main className="flex flex-1 flex-col items-center justify-center gap-4 px-6 text-center">
        <p className="text-foreground/70">{error}</p>
        <Link href="/centro/registro" className="font-medium text-accent">
          Registrar un centro
        </Link>
      </main>
    );
  }

  if (!centros || !centroActivoId) {
    return (
      <main className="flex flex-1 items-center justify-center">
        <p className="text-foreground/60">Cargando...</p>
      </main>
    );
  }

  const centroActivo = centros.find((c) => c.id === centroActivoId) ?? centros[0];
  const esDueno = centroActivo.user_id === userId;
  const tabs =
    centroActivo.tipo === "hospital" || centroActivo.tipo === "refugio"
      ? [...TABS_BASE, TAB_PERSONAS, TAB_CONSUMO]
      : TABS_BASE;

  return (
    <CentroActivoProvider
      centros={centros}
      centroActivo={centroActivo}
      esDueno={esDueno}
      setCentroActivoId={setCentroActivoId}
      actualizarCentroActivo={actualizarCentroActivo}
    >
      <div className="flex flex-1 flex-col">
        <header className="flex flex-col gap-3 border-b border-foreground/10 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
          {centros.length > 1 ? (
            <select
              value={centroActivoId}
              onChange={(e) => setCentroActivoId(e.target.value)}
              className="h-10 min-w-0 max-w-full truncate rounded-lg border border-foreground/20 bg-background px-2 text-sm font-medium text-foreground sm:max-w-xs"
              aria-label="Centro activo"
            >
              {centros.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nombre}
                </option>
              ))}
            </select>
          ) : (
            <span className="min-w-0 truncate font-semibold text-foreground sm:max-w-xs">
              {centroActivo.nombre}
            </span>
          )}

          <button
            onClick={handleLogout}
            className="text-sm font-medium text-foreground/60 hover:text-foreground"
          >
            Cerrar sesión
          </button>
        </header>

        <nav className="flex gap-1 overflow-x-auto border-b border-foreground/10 px-4">
          {tabs.map((tab) => (
            <Link
              key={tab.href}
              ref={(el) => {
                tabRefs.current[tab.href] = el;
              }}
              href={tab.href}
              className={`whitespace-nowrap border-b-2 px-3 py-3 text-sm font-medium transition-colors ${
                pathname === tab.href
                  ? "border-accent text-accent"
                  : "border-transparent text-foreground/60 hover:text-foreground"
              }`}
            >
              {tab.label}
            </Link>
          ))}
        </nav>

        <main className="flex-1 px-6 py-8">{children}</main>
      </div>
    </CentroActivoProvider>
  );
}
