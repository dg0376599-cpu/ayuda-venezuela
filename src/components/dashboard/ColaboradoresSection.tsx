"use client";

import { useEffect, useState, type FormEvent } from "react";
import { createClient } from "@/lib/supabase/client";
import { Field, inputClass, tableActionClass } from "@/components/forms/Field";
import type { ColaboradorCentro } from "@/types/database";

export function ColaboradoresSection({ centroId }: { centroId: string }) {
  const supabase = createClient();

  const [colaboradores, setColaboradores] = useState<ColaboradorCentro[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [email, setEmail] = useState("");
  const [invitando, setInvitando] = useState(false);

  async function cargar() {
    setCargando(true);
    const { data, error: fetchError } = await supabase
      .from("colaboradores_centro")
      .select("*")
      .eq("centro_id", centroId)
      .order("invitado_en", { ascending: false });

    if (fetchError) setError(fetchError.message);
    else {
      setColaboradores(data ?? []);
      setError(null);
    }
    setCargando(false);
  }

  useEffect(() => {
    let activo = true;

    (async () => {
      setCargando(true);
      const { data, error: fetchError } = await supabase
        .from("colaboradores_centro")
        .select("*")
        .eq("centro_id", centroId)
        .order("invitado_en", { ascending: false });

      if (!activo) return;
      if (fetchError) setError(fetchError.message);
      else {
        setColaboradores(data ?? []);
        setError(null);
      }
      setCargando(false);
    })();

    return () => {
      activo = false;
    };
  }, [supabase, centroId]);

  async function handleInvitar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setInvitando(true);
    setError(null);

    const { error: insertError } = await supabase.from("colaboradores_centro").insert({
      centro_id: centroId,
      email_invitado: email.trim(),
    });

    setInvitando(false);
    if (insertError) {
      setError(
        insertError.message.includes("duplicate")
          ? "Ese email ya fue invitado a este centro."
          : insertError.message,
      );
      return;
    }
    setEmail("");
    cargar();
  }

  async function handleQuitar(id: string) {
    const { error: deleteError } = await supabase
      .from("colaboradores_centro")
      .delete()
      .eq("id", id);
    if (deleteError) {
      setError(deleteError.message);
      return;
    }
    cargar();
  }

  return (
    <div className="flex flex-col gap-4 border-t border-foreground/10 pt-6">
      <div>
        <h2 className="font-semibold text-foreground">Colaboradores</h2>
        <p className="text-sm text-foreground/60">
          Invitá a otras personas para que gestionen este centro con su propia cuenta.
        </p>
      </div>

      <form onSubmit={handleInvitar} className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="flex-1">
          <Field label="Email a invitar" htmlFor="email-colaborador">
            <input
              id="email-colaborador"
              type="email"
              className={inputClass}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </Field>
        </div>
        <button
          type="submit"
          disabled={invitando}
          className="flex h-12 items-center justify-center rounded-lg bg-accent px-5 font-semibold text-white transition-colors hover:bg-accent-dark disabled:opacity-50"
        >
          {invitando ? "Invitando..." : "Invitar"}
        </button>
      </form>

      {error && (
        <p className="rounded-lg bg-accent/10 px-4 py-3 text-sm text-accent-dark">{error}</p>
      )}

      {cargando ? (
        <p className="text-sm text-foreground/60">Cargando...</p>
      ) : colaboradores.length === 0 ? (
        <p className="text-sm text-foreground/60">Todavía no invitaste a nadie.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {colaboradores.map((c) => (
            <li
              key={c.id}
              className="flex items-center justify-between gap-3 rounded-lg border border-foreground/10 px-4 py-3"
            >
              <div className="flex flex-col">
                <span className="font-medium text-foreground">{c.email_invitado}</span>
                <span
                  className={`w-fit rounded-full px-2 py-0.5 text-xs font-semibold ${
                    c.aceptado
                      ? "bg-green-600/10 text-green-700"
                      : "bg-foreground/10 text-foreground/60"
                  }`}
                >
                  {c.aceptado ? "Aceptado" : "Pendiente"}
                </span>
              </div>
              <button
                onClick={() => handleQuitar(c.id)}
                className={`${tableActionClass} text-sm font-medium text-accent-dark`}
              >
                Quitar
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
