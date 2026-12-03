import Link from "next/link";
import { categories, toolsIn, toolPath } from "@/lib/tools";

// Menus déroulants : chaque catégorie affiche ses outils
export function DesktopMenu() {
  return (
    <nav className="hidden items-center gap-1 text-sm font-medium text-muted lg:flex">
      {categories.map((c) => (
        <div key={c.id} className="group relative">
          <Link href={`/${c.id}/`} className="block rounded-md px-2.5 py-2 hover:bg-brand-soft hover:text-brand">{c.name}</Link>
          <div className="invisible absolute left-0 top-full z-30 w-72 translate-y-1 rounded-xl border border-line bg-white p-2 opacity-0 shadow-lg transition group-hover:visible group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100">
            {toolsIn(c.id).map((t) => (
              <Link key={t.slug} href={toolPath(t)} className="flex items-start gap-3 rounded-lg px-3 py-2 hover:bg-paper">
                <span className="text-lg">{t.icon}</span>
                <span><span className="block font-semibold text-ink">{t.name}</span><span className="block text-xs text-muted">{t.short}</span></span>
              </Link>
            ))}
          </div>
        </div>
      ))}
    </nav>
  );
}

export function MobileMenu() {
  return (
    <details className="lg:hidden">
      <summary className="btn-ghost cursor-pointer list-none whitespace-nowrap px-3 py-1.5 text-sm">☰ Menu</summary>
      <div className="fixed left-3 right-3 top-16 z-30 max-h-[75vh] overflow-y-auto rounded-xl border border-line bg-white p-3 shadow-lg">
        {categories.map((c) => (
          <div key={c.id} className="mb-3">
            <Link href={`/${c.id}/`} className="mb-1 block text-xs font-bold uppercase tracking-wide text-brand">{c.icon} {c.name}</Link>
            {toolsIn(c.id).map((t) => (
              <Link key={t.slug} href={toolPath(t)} className="block rounded-md px-2 py-1.5 text-sm hover:bg-paper">{t.icon} {t.name}</Link>
            ))}
          </div>
        ))}
      </div>
    </details>
  );
}
