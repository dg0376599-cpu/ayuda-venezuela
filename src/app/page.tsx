import Link from "next/link";
import { FileDown } from "lucide-react";

export default function Home() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center px-6 py-12">
      <div className="flex w-full max-w-md flex-col items-center gap-10 text-center">
        <div className="flex flex-col gap-3">
          <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            Ayuda Venezuela
          </h1>
          <p className="text-lg text-foreground/70">
            Centros de acopio, refugios y hospitales tras el terremoto de
            junio 2026.
          </p>
        </div>

        <div className="flex w-full flex-col gap-4">
          <Link
            href="/centro/login"
            className="flex min-h-16 w-full items-center justify-center rounded-xl border-2 border-foreground/20 px-6 text-center text-lg font-semibold text-foreground transition-colors hover:border-foreground/40 hover:bg-foreground/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground"
          >
            Soy un centro de acopio / refugio / hospital
          </Link>

          <Link
            href="/directorio"
            className="flex min-h-16 w-full items-center justify-center rounded-xl bg-accent px-6 text-center text-lg font-semibold text-white transition-colors hover:bg-accent-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            Quiero ayudar / donar
          </Link>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-sm">
          <Link
            href="/como-funciona"
            className="font-medium text-foreground/60 transition-colors hover:text-foreground"
          >
            ¿Cómo funciona?
          </Link>
          <span className="text-foreground/30" aria-hidden="true">
            ·
          </span>
          <a
            href="/guia-ayuda-venezuela.pdf"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 font-medium text-foreground/60 transition-colors hover:text-foreground"
          >
            <FileDown className="h-4 w-4" aria-hidden="true" />
            Descargar guía en PDF
          </a>
        </div>
      </div>
    </main>
  );
}
