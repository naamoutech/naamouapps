"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { categories, toolsIn, toolPath } from "@/lib/tools";

// Menus déroulants : chaque catégorie affiche ses outils, et le menu se replie dès qu'un choix est fait
export function DesktopMenu() {
  const [open, setOpen] = useState<string | null>(null);
  const pathname = usePathname();
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Après un choix, le menu reste fermé tant que la souris n'a pas quitté la catégorie
  const locked = useRef<string | null>(null);
  useEffect(() => setOpen(null), [pathname]);
  const close = () => { locked.current = open; setOpen(null); (document.activeElement as HTMLElement | null)?.blur(); };

  return (
    <nav className="hidden items-center gap-1 text-base font-medium text-ink/75 lg:flex" onKeyDown={(e) => e.key === "Escape" && close()}>
      {categories.map((c) => (
        <div key={c.id} className="relative"
          onMouseEnter={() => { if (timer.current) clearTimeout(timer.current); if (locked.current !== c.id) setOpen(c.id); }}
          onMouseMove={() => { if (!open && locked.current !== c.id) setOpen(c.id); }}
          onMouseLeave={() => { locked.current = null; timer.current = setTimeout(() => setOpen((o) => (o === c.id ? null : o)), 120); }}>
          <Link href={`/${c.id}/`} onClick={close} onFocus={() => { if (locked.current !== c.id) setOpen(c.id); }} aria-expanded={open === c.id}
            className={`block whitespace-nowrap rounded-lg px-3.5 py-2.5 hover:bg-brand-soft hover:text-brand ${open === c.id ? "bg-brand-soft text-brand" : ""}`}>{c.name}</Link>
          {open === c.id && (
            <div className="absolute left-0 top-full z-30 w-80 pt-1" data-menu="desktop">
              <div className="rounded-xl border border-line bg-white p-2 shadow-lg">
                {toolsIn(c.id).map((t) => (
                  <Link key={t.slug} href={toolPath(t)} onClick={close} className="flex items-start gap-3 rounded-lg px-3 py-2 hover:bg-paper">
                    <span className="text-lg">{t.icon}</span>
                    <span><span className="block font-semibold text-ink">{t.name}</span><span className="block text-xs text-muted">{t.short}</span></span>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      ))}
    </nav>
  );
}

export function MobileMenu() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  useEffect(() => setOpen(false), [pathname]);
  return (
    <div className="lg:hidden">
      <button onClick={() => setOpen(!open)} aria-expanded={open} className="btn-ghost whitespace-nowrap px-3 py-2 text-sm max-[380px]:px-2 sm:px-4 sm:text-base">{open ? "✕ Fermer" : "☰ Menu"}</button>
      {open && (
        <>
          <div className="fixed inset-0 top-[4.6rem] z-20 bg-black/20" onClick={() => setOpen(false)} />
          <div className="fixed left-3 right-3 top-[4.6rem] z-30 max-h-[75vh] overflow-y-auto rounded-xl border border-line bg-white p-3 shadow-lg" data-menu="mobile">
            {categories.map((c) => (
              <div key={c.id} className="mb-3">
                <Link href={`/${c.id}/`} onClick={() => setOpen(false)} className="mb-1 block text-xs font-bold uppercase tracking-wide text-brand">{c.icon} {c.name}</Link>
                {toolsIn(c.id).map((t) => (
                  <Link key={t.slug} href={toolPath(t)} onClick={() => setOpen(false)} className="block rounded-md px-2 py-1.5 text-sm hover:bg-paper">{t.icon} {t.name}</Link>
                ))}
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
