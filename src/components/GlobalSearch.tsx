"use client";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { tools, categories } from "@/lib/tools";

const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
const catName = (id: string) => categories.find((c) => c.id === id)?.name || id;
const index = tools.map((t) => ({ t, hay: norm([t.name, t.short, (t.keywords || []).join(" "), catName(t.category)].join(" ")) }));

export default function GlobalSearch() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setOpen(true); }
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  useEffect(() => { if (open) { setQ(""); setTimeout(() => inputRef.current?.focus(), 30); } }, [open]);

  const results = useMemo(() => {
    const n = norm(q.trim());
    if (!n) return [];
    const terms = n.split(/\s+/);
    return index.filter(({ hay }) => terms.every((w) => hay.includes(w))).slice(0, 12).map(({ t }) => t);
  }, [q]);

  const go = (cat: string, slug: string) => { setOpen(false); router.push(`/${cat}/${slug}/`); };
  const icon = (ic: string) => ic.startsWith("/") ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={ic} alt="" className="h-5 w-5 object-contain" /> : <span className="text-lg">{ic}</span>;

  return (
    <>
      {/* Barre (desktop) + icône (mobile), dans l'en-tête, sur toutes les pages */}
      <button onClick={() => setOpen(true)} aria-label="Rechercher un outil"
        className="flex items-center gap-2 rounded-lg border border-line bg-paper px-3 py-2 text-sm text-muted hover:border-brand hover:text-brand">
        <span>🔍</span><span className="hidden lg:inline">Rechercher un outil…</span>
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/40 p-4 pt-[12vh]" onClick={() => setOpen(false)}>
          <div className="w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center gap-2 border-b border-line px-4">
              <span className="text-lg text-muted">🔍</span>
              <input ref={inputRef} value={q} onChange={(e) => setQ(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter" && results[0]) go(results[0].category, results[0].slug); }}
                placeholder="Rechercher un outil (facture, visuel, réunion…)" className="w-full bg-transparent py-4 text-base outline-none" />
              <button onClick={() => setOpen(false)} className="text-muted hover:text-ink" aria-label="Fermer">✕</button>
            </div>
            <div className="max-h-[55vh] overflow-y-auto">
              {q.trim() === "" ? (
                <p className="px-4 py-6 text-center text-sm text-muted">Tapez le nom d&apos;un outil ou ce que vous voulez faire.</p>
              ) : results.length === 0 ? (
                <p className="px-4 py-6 text-center text-sm text-muted">Aucun outil trouvé. Proposez-le dans la <button onClick={() => go("bureau", "boite-idees")} className="text-brand underline">Boîte à idées</button>.</p>
              ) : (
                results.map((t) => (
                  <button key={t.slug} onClick={() => go(t.category, t.slug)} className="flex w-full items-center gap-3 px-4 py-2.5 text-left hover:bg-paper">
                    {icon(t.icon)}
                    <span className="min-w-0"><span className="block truncate font-medium">{t.name}</span><span className="block truncate text-xs text-muted">{catName(t.category)} · {t.short}</span></span>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
