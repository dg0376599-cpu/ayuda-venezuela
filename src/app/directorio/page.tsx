import { createClient } from "@/lib/supabase/server";
import DirectorioClient from "@/components/directorio/DirectorioClient";

// Siempre fresco: es un directorio de emergencia, no algo para cachear.
export const dynamic = "force-dynamic";

export default async function DirectorioPage() {
  const supabase = await createClient();

  const [{ data: centros }, { data: necesidades }] = await Promise.all([
    supabase.from("centros").select("*").order("created_at", { ascending: false }),
    supabase.from("necesidades").select("*"),
  ]);

  return <DirectorioClient centrosIniciales={centros ?? []} necesidadesIniciales={necesidades ?? []} />;
}
