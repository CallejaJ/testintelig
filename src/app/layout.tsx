import type { Metadata } from "next";
import Link from "next/link";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Testintelig · Test de razonamiento gratuito",
  description:
    "Test de razonamiento gratuito y sin ánimo de lucro: 40 preguntas, unos 25 minutos, puntuado con Teoría de Respuesta al Ítem y con su margen de error.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col font-sans">
        <header className="border-b border-zinc-200 bg-white">
          <nav className="mx-auto flex max-w-4xl items-center justify-between px-4 py-3">
            <Link href="/" className="font-semibold tracking-tight">
              Testintelig
            </Link>
            <div className="flex gap-4 text-sm text-zinc-600">
              <Link href="/metodo" className="hover:text-zinc-900">
                Método y licencias
              </Link>
              <Link href="/test" className="font-medium text-accent hover:underline">
                Hacer el test
              </Link>
            </div>
          </nav>
        </header>
        <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8">{children}</main>
        <footer className="border-t border-zinc-200 bg-white text-xs text-zinc-500">
          <div className="mx-auto max-w-4xl px-4 py-4">
            Proyecto gratuito y sin ánimo de lucro. No es una prueba clínica. Matrices: MaRs-IB (CC BY-NC),{" "}
            <Link href="/metodo#licencias" className="underline">
              ver atribución
            </Link>
            .
          </div>
        </footer>
      </body>
    </html>
  );
}
