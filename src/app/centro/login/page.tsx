"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { createClient } from "@/lib/supabase/client";
import { traducirErrorAuth } from "@/lib/supabase/errors";
import { Field } from "@/components/forms/Field";
import { Logo } from "@/components/Logo";

const inputClass =
  "h-12 w-full rounded-lg border border-foreground/15 bg-background px-3.5 text-base text-foreground placeholder:text-foreground/35 transition-all duration-150 focus:border-accent/60 focus:outline-none focus:ring-4 focus:ring-accent/10";

const buttonClass =
  "flex h-12 w-full items-center justify-center rounded-lg bg-accent/90 px-6 text-base font-semibold text-white shadow-sm transition-all duration-150 hover:bg-accent hover:shadow-md active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50 disabled:active:scale-100";

export default function LoginCentroPage() {
  const router = useRouter();
  const supabase = createClient();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const { error: signInError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (signInError) {
      setError(traducirErrorAuth(signInError.message));
      setLoading(false);
      return;
    }

    // Si tenía una invitación pendiente a algún centro con este mismo
    // email, queda vinculada de una vez.
    await supabase.rpc("aceptar_invitaciones_pendientes");

    const { data: esAdmin } = await supabase.rpc("es_admin");
    router.push(esAdmin ? "/admin" : "/centro/dashboard");
    router.refresh();
  }

  return (
    <main className="flex flex-1 flex-col items-center justify-center px-6 py-16">
      <div className="flex w-full max-w-sm flex-col items-center gap-8">
        <Link
          href="/"
          className="self-start text-sm text-foreground/50 transition-colors hover:text-foreground"
        >
          ← Volver
        </Link>

        <div className="flex flex-col items-center gap-4 text-center">
          <Logo className="h-12 w-12" />
          <div className="flex flex-col gap-1.5">
            <h1 className="text-3xl font-bold tracking-tight text-foreground">
              Iniciar sesión
            </h1>
            <p className="text-sm text-foreground/60">
              Accedé al panel de tu centro de acopio, refugio u hospital.
            </p>
          </div>
        </div>

        <div className="w-full rounded-2xl border border-foreground/10 bg-background p-6 shadow-sm shadow-black/5 sm:p-8">
          <form onSubmit={handleSubmit} className="flex flex-col gap-5">
            <Field label="Email" htmlFor="email">
              <input
                id="email"
                type="email"
                className={inputClass}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                required
              />
            </Field>

            <Field label="Contraseña" htmlFor="password">
              <input
                id="password"
                type="password"
                className={inputClass}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                required
              />
            </Field>

            {error && (
              <p className="rounded-lg border border-accent/20 bg-accent/5 px-4 py-3 text-sm text-accent-dark">
                {error}
              </p>
            )}

            <button type="submit" disabled={loading} className={buttonClass}>
              {loading ? "Ingresando..." : "Ingresar"}
            </button>
          </form>
        </div>

        <p className="text-sm text-foreground/60">
          ¿No tenés cuenta?{" "}
          <Link
            href="/centro/registro"
            className="font-medium text-accent transition-colors hover:text-accent-dark"
          >
            Registrate
          </Link>
        </p>
      </div>
    </main>
  );
}
