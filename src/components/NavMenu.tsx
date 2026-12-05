"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { categories } from "@/lib/tools";
import { usePlan, isPremium } from "@/lib/plan";

// Couleurs des boutons catégories (version Pro) : rouge, jaune, vert, bleu…
const PRO_COLORS: Record<string, string> = {
  accueil: "linear-gradient(135deg,#334155,#1e293b)",
  bureau: "linear-gradient(135deg,#ef4444,#b91c1c)",
  finance: "linear-gradient(135deg,#f59e0b,#d97706)",
  commerce: "linear-gradient(135deg,#16a34a,#15803d)",
  evenementiel: "linear-gradient(135deg,#2563eb,#1d4ed8)",
  idees: "linear-gradient(135deg,#9333ea,#7e22ce)",
};

// Barre Pro : menu remplacé par des boutons catégories colorés, en cadre rectangulaire, animés au survol
export function ProNav() {
  const plan = usePlan();
  const pathname = usePathname();
  if (!isPremium(plan)) return null;
  const btn = "shrink-0 whitespace-nowrap rounded-lg px-3 py-1.5 text-sm font-bold text-white shadow-sm transition hover:-translate-y-0.5 hover:brightness-110 hover:shadow-md";
  const items: [string, string, string][] = [
    ["/", "Accueil", "accueil"],
    ...categories.map((c) => [`/${c.id}/`, c.name, c.id] as [string, string, string]),
    ["/bureau/boite-idees/", "💡 Boîte à idées", "idees"],
  ];
  return (
    <nav className="flex min-w-0 flex-1 items-center gap-2 overflow-x-auto px-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      {items.map(([href, label, id]) => {
        const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
        return (
          <Link key={href} href={href} aria-current={active ? "page" : undefined}
            className={`${btn} ${active ? "ring-2 ring-white/70 ring-offset-1" : ""}`}
            style={{ background: PRO_COLORS[id] || PRO_COLORS.accueil }}>{label}</Link>
        );
      })}
    </nav>
  );
}

// Menu simple, sans liste déroulante : un clic sur un menu ouvre la page de ses solutions
export function DesktopMenu() {
  const pathname = usePathname();
  const plan = usePlan();
  if (isPremium(plan)) return null; // en Pro : barre colorée (ProNav) à la place
  return (
    <nav className="hidden items-center gap-1 text-base font-medium text-ink/75 xl:flex">
      <Link href="/" aria-current={pathname === "/" ? "page" : undefined}
        className={`block whitespace-nowrap rounded-lg px-3 py-2.5 hover:bg-brand-soft hover:text-brand ${pathname === "/" ? "bg-brand-soft text-brand" : ""}`}>Accueil</Link>
      {categories.map((c) => {
        const active = pathname.startsWith(`/${c.id}/`) || pathname === `/${c.id}`;
        return (
          <Link key={c.id} href={`/${c.id}/`} aria-current={active ? "page" : undefined}
            className={`block whitespace-nowrap rounded-lg px-3 py-2.5 hover:bg-brand-soft hover:text-brand ${active ? "bg-brand-soft text-brand" : ""}`}>{c.name}</Link>
        );
      })}
      <Link href="/bureau/boite-idees/" title="Boîte à idées" className="flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-2.5 hover:bg-brand-soft hover:text-brand">
        <span className="blink-bulb text-lg">💡</span>Boîte à idées
      </Link>
    </nav>
  );
}

export function MobileMenu() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const plan = usePlan();
  useEffect(() => setOpen(false), [pathname]);
  if (isPremium(plan)) return null; // en Pro : barre colorée (ProNav) à la place
  return (
    <div className="xl:hidden">
      <button onClick={() => setOpen(!open)} aria-expanded={open} className="btn-ghost whitespace-nowrap px-3 py-2 text-sm max-[380px]:px-2 sm:px-4 sm:text-base">{open ? "✕" : "☰"}<span className="hidden lg:inline"> {open ? "Fermer" : "Menu"}</span></button>
      {open && (
        <>
          <div className="fixed inset-0 top-[4.6rem] z-20 bg-black/20" onClick={() => setOpen(false)} />
          <div className="fixed left-3 right-3 top-[4.6rem] z-30 rounded-xl border border-line bg-white p-2 shadow-lg" data-menu="mobile">
            <Link href="/" onClick={() => setOpen(false)} className="flex items-center gap-3 rounded-lg px-3 py-3 text-base font-semibold hover:bg-paper">
              <span className="text-xl">🏠</span>Accueil
            </Link>
            {categories.map((c) => (
              <Link key={c.id} href={`/${c.id}/`} onClick={() => setOpen(false)} className="flex items-center gap-3 rounded-lg px-3 py-3 text-base font-semibold hover:bg-paper">
                <span className="text-xl">{c.icon}</span>{c.name}
              </Link>
            ))}
            <Link href="/bureau/boite-idees/" onClick={() => setOpen(false)} className="flex items-center gap-3 rounded-lg px-3 py-3 text-base font-semibold hover:bg-paper">
              <span className="blink-bulb text-xl">💡</span>Boîte à idées
            </Link>
          </div>
        </>
      )}
    </div>
  );
}
