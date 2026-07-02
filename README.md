# Ayuda Venezuela

Plataforma de ayuda humanitaria para centralizar centros de acopio, refugios
y hospitales tras el terremoto de junio 2026, y conectarlos con personas que
quieren donar.

## Stack

- Next.js 16 (App Router) + TypeScript
- Tailwind CSS v4
- Supabase (Postgres + Auth + Storage + Realtime)
- Leaflet / OpenStreetMap para mapas
- lucide-react para íconos
- Vercel para hosting

## Funcionalidades

- **Directorio público** (`/directorio`): mapa + lista de centros activos,
  filtros (tipo, municipio, insumo/categoría, talla de ropa infantil),
  ordenar por cercanía, botón de WhatsApp y aviso de "voy en camino".
- **Búsqueda de persona ingresada** (`/directorio/buscar-persona`): match
  exacto nombre + cédula vía RPC, sin exponer ninguna lista.
- **Dashboard de centro** (`/centro/dashboard`): perfil, inventario (con
  alerta de stock en cero), necesidades urgentes, personas ingresadas
  (hospital/refugio), registro de consumo, avisos de llegada, colaboradores.
- **Colaboradores por centro**: el dueño invita por email sin envío de
  correo; al registrarse o iniciar sesión con ese email, la cuenta queda
  vinculada automáticamente al centro.
- **Panel de administrador** (`/admin`): activar/desactivar centros, marcar
  "bajo revisión", ver reportes recibidos (con prioridad para abuso/maltrato).
- **Reportar un centro**: formulario público, solo el admin puede leer los
  reportes.
- **`/como-funciona`**: guía de uso + descarga de PDF.

## Setup local

1. Crear un proyecto en [supabase.com](https://supabase.com).
2. Copiar `.env.local.example` a `.env.local` y completar con la URL y anon
   key del proyecto (Settings → API).
3. Correr **todos** los archivos de `supabase/migrations/` en el SQL Editor
   de Supabase, **en orden por fecha** (el nombre empieza con un timestamp).
   Todos están escritos para ser seguros de re-correr.
4. Instalar dependencias y levantar el servidor de desarrollo:

   ```bash
   npm install
   npm run dev
   ```

5. Abrir [http://localhost:3000](http://localhost:3000).

### Marcarte como administrador

No hay un rol de admin por defecto. Para acceder a `/admin`:

1. Creá una cuenta (podés usar `/centro/registro` o crear el usuario
   directo desde el Dashboard de Supabase → Authentication → Users).
2. Copiá su UID y corré en el SQL Editor:

   ```sql
   insert into public.admins (user_id) values ('<uid>');
   ```

3. Iniciá sesión con esa cuenta en `/centro/login` — te redirige directo a
   `/admin`.

## Estructura relevante

- `supabase/migrations/` — esquema de la base de datos y políticas de RLS,
  en orden cronológico. Es la fuente de verdad del schema.
- `src/lib/supabase/client.ts` — cliente de Supabase para Client Components.
- `src/lib/supabase/server.ts` — cliente de Supabase para Server
  Components/Actions/Route Handlers (usa `cookies()` async, propio de
  Next.js 16).
- `src/lib/supabase/proxy.ts` + `proxy.ts` (raíz) — refresca la sesión de
  Supabase en cada request. En Next.js 16 el antiguo `middleware.ts` pasó a
  llamarse `proxy.ts` y exporta una función `proxy()` en vez de `middleware()`.
- `src/types/database.ts` — tipos de las tablas y RPCs de Supabase.
- `src/components/dashboard/CentroActivoContext.tsx` — contexto de "centro
  activo" que comparte el dashboard con sus páginas hijas (una cuenta puede
  tener o colaborar en más de un centro).

## Notas de seguridad

- `personas_ingresadas` nunca se expone vía `SELECT` público. El único
  acceso desde el cliente es la función `buscar_persona(nombre, cedula)`
  (RPC), que exige coincidencia exacta de ambos campos y solo devuelve el
  centro y estado de una persona puntual — nunca una lista.
- `reportes_centro` (motivo, descripción) solo lo puede leer un admin.
  El directorio público solo muestra la etiqueta genérica "bajo revisión",
  nunca el contenido del reporte.
- `admins` no tiene ningún acceso vía API (ni policies ni grants a
  anon/authenticated) — se gestiona a mano desde el SQL Editor.
- Todo esto está reforzado con Row Level Security en Postgres, no solo
  oculto en el frontend.
