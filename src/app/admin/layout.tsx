"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { createClient } from "@/lib/supabase/client";

export default function AdminLayout({ children }: { children: ReactNode }) {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const [autorizado, setAutorizado] = useState<boolean | null>(null);

  // Confirma sesión + es_admin() antes de mostrar nada. Cualquier fallo
  // (sin sesión, o con sesión pero sin ser admin) manda a login — nunca
  // se filtra ni un parpadeo del contenido de /admin.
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

      const { data: esAdmin, error } = await supabase.rpc("es_admin");

      if (!activo) return;

      if (error || !esAdmin) {
        router.replace("/centro/login");
        return;
      }

      setAutorizado(true);
    })();

    return () => {
      activo = false;
    };
  }, [router, supabase]);

  useEffect(() => {
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session) router.replace("/centro/login");
    });
    return () => listener.subscription.unsubscribe();
  }, [router, supabase]);

  async function handleLogout() {
    const { error } = await supabase.auth.signOut();
    if (error) console.error("Error al cerrar sesión:", error);
  }

  if (!autorizado) {
    return (
      <main className="flex flex-1 items-center justify-center">
        <p className="text-foreground/60">Cargando...</p>
      </main>
    );
  }

  return (
    <div className="flex flex-1 flex-col">
      <header className="flex items-center justify-between border-b border-foreground/10 px-6 py-4">
        <span className="font-semibold text-foreground">Panel de administrador</span>
        <button
          onClick={handleLogout}
          className="text-sm font-medium text-foreground/60 hover:text-foreground"
        >
          Cerrar sesión
        </button>
      </header>
      <main className="flex-1 px-6 py-8">{children}</main>
    </div>
  );
}
