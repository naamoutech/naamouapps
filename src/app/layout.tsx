import type { Metadata, Viewport } from "next";
import Link from "next/link";
import "./globals.css";
import { DesktopMenu, MobileMenu, ProNav } from "@/components/NavMenu";
import GlobalSearch from "@/components/GlobalSearch";
import RegisterSW from "@/components/RegisterSW";
import Analytics from "@/components/Analytics";
import ExitGuard from "@/components/ExitGuard";
import Translator from "@/components/Translator";
import LangSwitch from "@/components/LangSwitch";
import HideOnHome, { HideOnHomeAndPro } from "@/components/HideOnHome";
import HeaderBanner from "@/components/HeaderBanner";
import TopBar from "@/components/TopBar";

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
      <head>
        <script dangerouslySetInnerHTML={{ __html: "try{var n=performance.getEntriesByType('navigation')[0];var reload=n?n.type==='reload':(performance.navigation&&performance.navigation.type===1);var p=location.pathname;if(reload&&p!=='/'&&p!=='/index.html'){if(sessionStorage.getItem('naamou_skip_reload_home')){sessionStorage.removeItem('naamou_skip_reload_home')}else{location.replace('/')}}}catch(e){}" }} />
      </head>
      <body className="min-h-screen overflow-x-clip antialiased">
        <Analytics />
        <ExitGuard />
        <Translator />
        <TopBar />
        <header className="sticky top-0 z-20 border-b border-line/70 bg-white/85 shadow-sm backdrop-blur-md">
          <div className="relative mx-auto flex h-[4.6rem] max-w-7xl items-center gap-2 px-3 sm:px-4 lg:gap-4">
            <Link href="/" className="flex shrink-0 items-center gap-2.5 text-lg font-bold">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/logo-icon.png" alt="" width={44} height={44} className="h-9 w-9 sm:h-11 sm:w-11" />
              <span className="text-xl font-extrabold italic tracking-tight max-[420px]:hidden sm:text-2xl"><span className="text-brand-dark">Naamou</span><span className="text-accent">Apps</span></span>
            </Link>
            <HideOnHome><DesktopMenu /></HideOnHome>
            <HideOnHome><ProNav /></HideOnHome>
            <HeaderBanner />
            <HideOnHome><div className="pointer-events-none absolute inset-x-0 top-0 flex h-full items-center justify-center"><div className="pointer-events-auto"><MobileMenu /></div></div></HideOnHome>
            <div className="ml-auto flex items-center gap-2"><HideOnHome><GlobalSearch /></HideOnHome><LangSwitch />
            <HideOnHomeAndPro><Link href="/pro/" className="whitespace-nowrap rounded-lg bg-ink px-3 py-2 text-sm font-semibold text-white hover:bg-brand max-[380px]:px-2 sm:px-4 sm:py-2.5"><span className="lg:hidden">Pro</span><span className="hidden lg:inline">Espace Pro</span></Link></HideOnHomeAndPro></div>
          </div>
        </header>
        <main className="mx-auto max-w-6xl overflow-x-hidden px-4 py-8">{children}</main>
        <footer className="mt-16 text-white" style={{ background: "linear-gradient(135deg,#6fb62d 0%,#3f8c17 48%,#5aa524 100%)" }}>
          <div className="mx-auto flex max-w-6xl flex-col items-center gap-2 px-4 py-5 text-sm text-white/90 md:flex-row md:justify-between md:gap-4">
            <p className="md:text-left">© {new Date().getFullYear()} NaamouApps @by TOD, un service Naamou Group.</p>
            <p className="text-center"><Link href="/conditions-utilisation/" className="hover:text-white hover:underline">Conditions d&apos;utilisation</Link> · <Link href="/confidentialite/" className="hover:text-white hover:underline">Politique de confidentialité</Link></p>
            <p className="md:text-right">Besoin d&apos;un outil sur mesure : <a href="mailto:contact@naamougroup.com" className="font-semibold text-white underline">contact@naamougroup.com</a></p>
          </div>
        </footer>
        <RegisterSW />
      </body>
    </html>
  );
}
