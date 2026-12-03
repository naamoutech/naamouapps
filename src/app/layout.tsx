import type { Metadata, Viewport } from "next";
import Link from "next/link";
import "./globals.css";
import { categories } from "@/lib/tools";
import RegisterSW from "@/components/RegisterSW";

export const metadata: Metadata = {
  title: { default: "NaamouApps — Plusieurs applis, une solution pour chaque problème", template: "%s · NaamouApps" },
  description:
    "Explorez, votre solution est sûrement ici. Petits outils gratuits du quotidien et espace pro pour les entreprises.",
  manifest: "/manifest.webmanifest",
  icons: { apple: "/apple-touch-icon.png" },
  openGraph: { title: "NaamouApps", description: "Plusieurs applis, une solution pour chaque problème.", images: ["/og-image.jpg"], locale: "fr_FR", type: "website" },
  metadataBase: new URL("https://naamouapps.com"),
};

export const viewport: Viewport = { themeColor: "#0a4aa3", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <body className="min-h-screen antialiased">
        <header className="sticky top-0 z-20 border-b border-line bg-white/95 backdrop-blur">
          <div className="mx-auto flex max-w-6xl items-center gap-6 px-4 py-3">
            <Link href="/" className="flex items-center gap-2 text-lg font-bold">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/logo-icon.png" alt="" width={36} height={36} className="h-9 w-9" />
              <span className="text-xl font-extrabold italic tracking-tight"><span className="text-brand-dark">Naamou</span><span className="text-accent">Apps</span></span>
            </Link>
            <nav className="hidden gap-5 text-sm font-medium text-muted md:flex">
              {categories.map((c) => (
                <Link key={c.id} href={`/${c.id}/`} className="hover:text-brand">
                  {c.name}
                </Link>
              ))}
            </nav>
            <Link href="/pro/" className="ml-auto rounded-lg bg-ink px-3 py-1.5 text-sm font-semibold text-white hover:bg-brand">
              Espace Pro
            </Link>
          </div>
        </header>
        <main className="mx-auto max-w-6xl px-4 py-8">{children}</main>
        <footer className="mt-16 border-t border-line bg-white">
          <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-6 text-sm text-muted md:flex-row md:justify-between">
            <p>© {new Date().getFullYear()} NaamouApps — un service Naamou Group.</p>
            <p>Gratuit, sans inscription. Vos fichiers restent dans votre appareil.</p>
          </div>
        </footer>
        <RegisterSW />
      </body>
    </html>
  );
}
