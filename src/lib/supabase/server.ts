import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import type { Database } from "@/types/database";

// En Server Components/Actions/Route Handlers de Next 16, cookies() es async.
// Si esto se llama desde un Server Component (no Action/Route Handler), las
// cookies son de solo lectura y setAll() falla en silencio (es lo esperado:
// la sesion ya se refresca en proxy.ts en cada request).
export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options),
            );
          } catch {
            // Server Component sin permiso de escritura — ignorar.
          }
        },
      },
    },
  );
}
