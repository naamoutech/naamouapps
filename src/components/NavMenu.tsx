"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { categories } from "@/lib/tools";

// Menu simple, sans liste déroulante : un clic sur un menu ouvre la page de ses solutions
export function DesktopMenu() {
  const pathname = usePathname();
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
  useEffect(() => setOpen(false), [pathname]);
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
