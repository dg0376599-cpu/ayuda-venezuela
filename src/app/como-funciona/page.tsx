import Link from "next/link";
import { FileDown } from "lucide-react";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Cómo funciona | Ayuda Venezuela",
  description: "Guía rápida de la plataforma: registrar un centro, invitar colaboradores, donar, buscar un familiar y reportar un centro.",
};

const SECCIONES = [
  {
    titulo: "Qué es la plataforma",
    contenido:
      "Ayuda Venezuela centraliza y da orden a los centros de acopio, refugios y hospitales que están recibiendo donaciones tras el terremoto de junio 2026, y los conecta con las personas que quieren donar. El directorio es público, no hace falta cuenta para usarlo, y se actualiza en vivo cuando un centro cambia lo que necesita.",
  },
  {
    titulo: "Cómo registrar un centro",
    contenido:
      "Si administrás un centro de acopio, refugio u hospital, entrá a \"Soy un centro de acopio / refugio / hospital\" desde la portada y completá el formulario: nombre, tipo, dirección, ubicación en el mapa, teléfono, horario y una foto de portada. Tu centro queda activo y visible en el directorio apenas terminás — no hay ningún paso de aprobación que esperar.",
    link: { href: "/centro/registro", label: "Registrar mi centro" },
  },
  {
    titulo: "Cómo invitar colaboradores",
    contenido:
      "Un centro no tiene por qué depender de una sola persona ni de compartir una contraseña. Desde el panel del centro, en Perfil → Colaboradores, el dueño puede invitar a alguien escribiendo su email. Cuando esa persona se registra o inicia sesión con ese mismo email, queda vinculada automáticamente y puede gestionar inventario, necesidades, personas ingresadas y avisos con su propia cuenta.",
  },
  {
    titulo: "Cómo donar",
    contenido:
      "Entrá a \"Quiero ayudar / donar\" para ver el directorio completo, con mapa y lista de centros. Podés filtrar por tipo de centro, municipio, insumo o categoría (por ejemplo, ropa infantil por talla), y ordenar por cercanía si compartís tu ubicación. Cada tarjeta tiene un botón directo a WhatsApp, y un botón \"Voy en camino\" para avisarle al centro que vas para allá.",
    link: { href: "/directorio", label: "Ver el directorio" },
  },
  {
    titulo: "Cómo buscar a un familiar",
    contenido:
      "Si buscás a alguien que fue trasladado a un refugio u hospital, usá \"Buscar persona ingresada\" desde el directorio. Escribí el nombre completo y la cédula exactos: si coinciden con un registro, te mostramos en qué centro está y su estado. Por privacidad, la plataforma nunca muestra una lista completa de personas ingresadas — solo permite esta búsqueda puntual, una por una.",
    link: { href: "/directorio/buscar-persona", label: "Buscar persona ingresada" },
  },
  {
    titulo: "Cómo reportar un centro",
    contenido:
      "Si un centro publicado te parece falso, no existe, o notás algo grave, usá \"Reportar este centro\" en su tarjeta del directorio. El reporte lo revisa el equipo de la plataforma en privado — nunca se hace público ni se le muestra al centro reportado. Si el equipo confirma un problema serio, el centro puede quedar marcado como \"bajo revisión\" en el directorio.",
  },
];

export default function ComoFuncionaPage() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-10 px-6 py-12">
      <div className="flex flex-col gap-2">
        <Link href="/" className="text-sm text-foreground/60 hover:text-foreground">
          ← Volver
        </Link>
        <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          Cómo funciona
        </h1>
        <p className="text-foreground/70">
          Una guía rápida de qué podés hacer en Ayuda Venezuela y cómo hacerlo.
        </p>
      </div>

      <div className="flex flex-col gap-8">
        {SECCIONES.map((s) => (
          <section key={s.titulo} className="flex flex-col gap-2">
            <h2 className="text-lg font-semibold text-foreground">{s.titulo}</h2>
            <p className="text-foreground/80">{s.contenido}</p>
            {s.link && (
              <Link href={s.link.href} className="w-fit text-sm font-medium text-accent hover:text-accent-dark">
                {s.link.label} →
              </Link>
            )}
          </section>
        ))}
      </div>

      <a
        href="/guia-ayuda-venezuela.pdf"
        target="_blank"
        rel="noopener noreferrer"
        className="flex h-14 w-full items-center justify-center gap-2 rounded-xl border-2 border-foreground/20 px-6 text-lg font-semibold text-foreground transition-colors hover:border-foreground/40 hover:bg-foreground/5 sm:w-fit"
      >
        <FileDown className="h-5 w-5" aria-hidden="true" />
        Descargar guía en PDF
      </a>
    </main>
  );
}
