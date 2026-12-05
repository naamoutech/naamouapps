"use client";
// Barre promo du haut : messages/pubs produits gérés par l'admin (dynamique, défilant).
// Cachée pour les abonnés Pro/Entreprise (offre « sans publicité »).
import { useEffect, useState } from "react";
import { API_BASE } from "@/lib/api";
import { usePlan, isPremium } from "@/lib/plan";

interface Promo { id: number; text: string; link: string; price?: string; old_price?: string; cta?: string }

export default function TopBar() {
  const premium = isPremium(usePlan());
  const [promos, setPromos] = useState<Promo[]>([]);
  const [i, setI] = useState(0);

  useEffect(() => {
    if (!API_BASE) return;
    fetch(API_BASE.replace(/\/$/, "") + "/promos").then((r) => r.ok ? r.json() : { promos: [] }).then((d) => setPromos(Array.isArray(d.promos) ? d.promos : [])).catch(() => {});
  }, []);
  useEffect(() => {
    if (promos.length < 2) return;
    const t = setInterval(() => setI((x) => (x + 1) % promos.length), 5000);
    return () => clearInterval(t);
  }, [promos.length]);

  if (premium || promos.length === 0) return null;
  const p = promos[i % promos.length];
  const hasPrice = !!(p.price || p.old_price);

  return (
    <div className="bg-ink text-white">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-x-3 gap-y-1 px-4 py-2 text-center text-sm">
        <span className="font-semibold text-accent">{p.text}</span>
        {hasPrice && (
          <span className="inline-flex items-center gap-2">
            {p.price && <span className="font-bold">{p.price}</span>}
            {p.old_price && <span className="text-white/60 line-through">{p.old_price}</span>}
          </span>
        )}
        {p.link ? (
          <a href={p.link} target="_blank" rel="noopener sponsored" className="inline-flex items-center gap-1 rounded-md bg-accent px-3 py-1 text-xs font-bold text-white hover:brightness-110">
            {p.cta || "Acheter"} <span aria-hidden>→</span>
          </a>
        ) : hasPrice ? null : <span aria-hidden>→</span>}
      </div>
    </div>
  );
}
