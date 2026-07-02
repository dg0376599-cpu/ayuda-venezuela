"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { createClient } from "@/lib/supabase/client";
import { traducirErrorAuth } from "@/lib/supabase/errors";
import { Field, inputClass, primaryButtonClass } from "@/components/forms/Field";
import { TIPOS_CENTRO } from "@/lib/centros";
import type { TipoCentro } from "@/types/database";

const MapaSeleccionUbicacion = dynamic(
  () => import("@/components/mapa/MapaSeleccionUbicacion"),
  { ssr: false, loading: () => <div className="h-72 w-full animate-pulse rounded-lg bg-foreground/10" /> },
);

export default function RegistroCentroPage() {
  const router = useRouter();
  const supabase = createClient();

  const [nombre, setNombre] = useState("");
  const [tipo, setTipo] = useState<TipoCentro>("acopio");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [direccion, setDireccion] = useState("");
  const [municipio, setMunicipio] = useState("");
  const [telefono, setTelefono] = useState("");
  const [horario, setHorario] = useState("");
  const [lat, setLat] = useState<number | null>(null);
  const [lng, setLng] = useState<number | null>(null);
  const [foto, setFoto] = useState<File | null>(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    if (lat == null || lng == null) {
      setError("Marcá la ubicación del centro en el mapa.");
      return;
    }
    if (!foto) {
      setError("Subí una foto de portada del centro.");
      return;
    }

    setLoading(true);
    try {
      const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
        email,
        password,
      });
      if (signUpError) throw signUpError;

      const user = signUpData.user;
      if (!user) throw new Error("No se pudo crear el usuario.");

      if (!signUpData.session) {
        setError(
          "Te enviamos un correo para confirmar tu cuenta. Confirmalo y después iniciá sesión para terminar de crear tu centro.",
        );
        setLoading(false);
        return;
      }

      // Si este email ya tenía una invitación pendiente como colaborador de
      // un centro existente, la vinculamos ahora y no creamos un centro
      // nuevo desde cero.
      const { data: invitacionesAceptadas } = await supabase.rpc(
        "aceptar_invitaciones_pendientes",
      );
      if ((invitacionesAceptadas ?? 0) > 0) {
        router.push("/centro/dashboard");
        router.refresh();
        return;
      }

      const extension = foto.name.split(".").pop() ?? "jpg";
      const path = `${user.id}/portada-${Date.now()}.${extension}`;

      const { error: uploadError } = await supabase.storage
        .from("centros")
        .upload(path, foto);
      if (uploadError) throw uploadError;

      const {
        data: { publicUrl },
      } = supabase.storage.from("centros").getPublicUrl(path);

      const { error: insertError } = await supabase.from("centros").insert({
        user_id: user.id,
        nombre,
        tipo,
        direccion,
        municipio,
        telefono,
        horario,
        lat,
        lng,
        foto_url: publicUrl,
      });
      if (insertError) throw insertError;

      router.push("/centro/dashboard");
      router.refresh();
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      setError(traducirErrorAuth(message));
      setLoading(false);
    }
  }

  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-8 px-6 py-12">
      <div className="flex flex-col gap-2">
        <Link href="/" className="text-sm text-foreground/60 hover:text-foreground">
          ← Volver
        </Link>
        <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          Registrá tu centro
        </h1>
        <p className="text-foreground/70">
          Tu centro queda activo y visible en el directorio público apenas
          completes este formulario.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-5">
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
            required
          >
            {TIPOS_CENTRO.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Email" htmlFor="email">
          <input
            id="email"
            type="email"
            className={inputClass}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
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
            minLength={6}
            required
          />
        </Field>

        <Field label="Dirección" htmlFor="direccion">
          <input
            id="direccion"
            className={inputClass}
            value={direccion}
            onChange={(e) => setDireccion(e.target.value)}
            required
          />
        </Field>

        <Field label="Municipio" htmlFor="municipio">
          <input
            id="municipio"
            className={inputClass}
            value={municipio}
            onChange={(e) => setMunicipio(e.target.value)}
            required
          />
        </Field>

        <Field label="Teléfono de contacto" htmlFor="telefono">
          <input
            id="telefono"
            type="tel"
            placeholder="0414-1234567"
            className={inputClass}
            value={telefono}
            onChange={(e) => setTelefono(e.target.value)}
            required
          />
        </Field>

        <Field label="Horario de recepción" htmlFor="horario">
          <input
            id="horario"
            placeholder="Ej: Lunes a domingo, 8am - 6pm"
            className={inputClass}
            value={horario}
            onChange={(e) => setHorario(e.target.value)}
            required
          />
        </Field>

        <Field label="Foto de portada" htmlFor="foto">
          <input
            id="foto"
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className={inputClass}
            onChange={(e) => setFoto(e.target.files?.[0] ?? null)}
            required
          />
        </Field>

        <Field label="Ubicación (tocá el mapa para marcarla)" htmlFor="mapa">
          <MapaSeleccionUbicacion
            lat={lat}
            lng={lng}
            onSeleccionar={(la, ln) => {
              setLat(la);
              setLng(ln);
            }}
          />
          {lat != null && lng != null && (
            <p className="text-sm text-foreground/60">
              {lat.toFixed(5)}, {lng.toFixed(5)}
            </p>
          )}
        </Field>

        {error && (
          <p className="rounded-lg bg-accent/10 px-4 py-3 text-sm text-accent-dark">
            {error}
          </p>
        )}

        <button type="submit" disabled={loading} className={primaryButtonClass}>
          {loading ? "Creando centro..." : "Registrar centro"}
        </button>

        <p className="text-center text-sm text-foreground/60">
          ¿Ya tenés cuenta?{" "}
          <Link href="/centro/login" className="font-medium text-accent">
            Iniciá sesión
          </Link>
        </p>
      </form>
    </main>
  );
}
