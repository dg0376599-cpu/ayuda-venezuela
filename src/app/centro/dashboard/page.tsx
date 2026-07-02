"use client";

import Image from "next/image";
import { useState, type FormEvent } from "react";
import { createClient } from "@/lib/supabase/client";
import { useCentroActivo } from "@/components/dashboard/CentroActivoContext";
import { Field, inputClass, primaryButtonClass } from "@/components/forms/Field";
import { ColaboradoresSection } from "@/components/dashboard/ColaboradoresSection";
import { TIPOS_CENTRO } from "@/lib/centros";
import type { TipoCentro } from "@/types/database";

export default function PerfilCentroPage() {
  const { centroActivo, esDueno, actualizarCentroActivo } = useCentroActivo();
  const supabase = createClient();

  const [editando, setEditando] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [nombre, setNombre] = useState(centroActivo.nombre);
  const [tipo, setTipo] = useState<TipoCentro>(centroActivo.tipo);
  const [direccion, setDireccion] = useState(centroActivo.direccion ?? "");
  const [municipio, setMunicipio] = useState(centroActivo.municipio ?? "");
  const [telefono, setTelefono] = useState(centroActivo.telefono ?? "");
  const [horario, setHorario] = useState(centroActivo.horario ?? "");
  const [foto, setFoto] = useState<File | null>(null);

  function iniciarEdicion() {
    setNombre(centroActivo.nombre);
    setTipo(centroActivo.tipo);
    setDireccion(centroActivo.direccion ?? "");
    setMunicipio(centroActivo.municipio ?? "");
    setTelefono(centroActivo.telefono ?? "");
    setHorario(centroActivo.horario ?? "");
    setFoto(null);
    setError(null);
    setEditando(true);
  }

  async function handleGuardar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setGuardando(true);
    setError(null);

    try {
      let foto_url = centroActivo.foto_url;

      if (foto) {
        const extension = foto.name.split(".").pop() ?? "jpg";
        const path = `${centroActivo.user_id}/portada-${Date.now()}.${extension}`;
        const { error: uploadError } = await supabase.storage.from("centros").upload(path, foto);
        if (uploadError) throw uploadError;
        foto_url = supabase.storage.from("centros").getPublicUrl(path).data.publicUrl;
      }

      const cambios = { nombre, tipo, direccion, municipio, telefono, horario, foto_url };
      const { error: updateError } = await supabase
        .from("centros")
        .update(cambios)
        .eq("id", centroActivo.id);
      if (updateError) throw updateError;

      actualizarCentroActivo(cambios);
      setEditando(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setGuardando(false);
    }
  }

  if (editando) {
    return (
      <form onSubmit={handleGuardar} className="flex max-w-xl flex-col gap-5">
        <h1 className="text-xl font-bold text-foreground">Editar perfil</h1>

        <Field label="Nombre del centro" htmlFor="nombre">
          <input
            id="nombre"
            className={inputClass}
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            required
          />
        </Field>

        <Field label="Tipo" htmlFor="tipo">
          <select
            id="tipo"
            className={inputClass}
            value={tipo}
            onChange={(e) => setTipo(e.target.value as TipoCentro)}
          >
            {TIPOS_CENTRO.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Dirección" htmlFor="direccion">
          <input
            id="direccion"
            className={inputClass}
            value={direccion}
            onChange={(e) => setDireccion(e.target.value)}
          />
        </Field>

        <Field label="Municipio" htmlFor="municipio">
          <input
            id="municipio"
            className={inputClass}
            value={municipio}
            onChange={(e) => setMunicipio(e.target.value)}
          />
        </Field>

        <Field label="Teléfono de contacto" htmlFor="telefono">
          <input
            id="telefono"
            type="tel"
            className={inputClass}
            value={telefono}
            onChange={(e) => setTelefono(e.target.value)}
          />
        </Field>

        <Field label="Horario de recepción" htmlFor="horario">
          <input
            id="horario"
            className={inputClass}
            value={horario}
            onChange={(e) => setHorario(e.target.value)}
          />
        </Field>

        <Field label="Cambiar foto de portada (opcional)" htmlFor="foto">
          <input
            id="foto"
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className={inputClass}
            onChange={(e) => setFoto(e.target.files?.[0] ?? null)}
          />
        </Field>

        {error && (
          <p className="rounded-lg bg-accent/10 px-4 py-3 text-sm text-accent-dark">{error}</p>
        )}

        <div className="flex gap-3">
          <button type="submit" disabled={guardando} className={primaryButtonClass}>
            {guardando ? "Guardando..." : "Guardar cambios"}
          </button>
          <button
            type="button"
            onClick={() => setEditando(false)}
            className="flex h-14 items-center justify-center rounded-xl border-2 border-foreground/20 px-6 font-semibold text-foreground hover:bg-foreground/5"
          >
            Cancelar
          </button>
        </div>
      </form>
    );
  }

  return (
    <div className="flex max-w-xl flex-col gap-6">
      {!centroActivo.activo && (
        <p className="rounded-lg border border-accent/20 bg-accent/5 px-4 py-3 text-sm text-accent-dark">
          Este centro está desactivado y no aparece en el directorio público. Si creés que es un
          error, contactá al equipo de la plataforma.
        </p>
      )}

      {centroActivo.foto_url && (
        <div className="relative h-48 w-full overflow-hidden rounded-xl bg-foreground/10">
          <Image
            src={centroActivo.foto_url}
            alt={centroActivo.nombre}
            fill
            className="object-cover"
          />
        </div>
      )}

      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-bold text-foreground">{centroActivo.nombre}</h1>
        <span className="text-sm font-medium uppercase tracking-wide text-accent">
          {TIPOS_CENTRO.find((t) => t.value === centroActivo.tipo)?.label}
        </span>
      </div>

      <dl className="flex flex-col gap-3 text-foreground">
        <div>
          <dt className="text-sm text-foreground/60">Dirección</dt>
          <dd>
            {centroActivo.direccion || "—"}
            {centroActivo.municipio ? `, ${centroActivo.municipio}` : ""}
          </dd>
        </div>
        <div>
          <dt className="text-sm text-foreground/60">Teléfono</dt>
          <dd>{centroActivo.telefono || "—"}</dd>
        </div>
        <div>
          <dt className="text-sm text-foreground/60">Horario de recepción</dt>
          <dd>{centroActivo.horario || "—"}</dd>
        </div>
      </dl>

      {esDueno ? (
        <button onClick={iniciarEdicion} className={primaryButtonClass}>
          Editar perfil
        </button>
      ) : (
        <p className="text-sm text-foreground/50">
          Sos colaborador de este centro. Solo el dueño original puede editar el perfil.
        </p>
      )}

      {esDueno && <ColaboradoresSection centroId={centroActivo.id} />}
    </div>
  );
}
