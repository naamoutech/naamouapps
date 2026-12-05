"use client";
// Barre promo du haut : messages/pubs produits gérés par l'admin (dynamique, défilant).
// Cachée pour les abonnés Pro/Entreprise (offre « sans publicité »).
import { useEffect, useState } from "react";
import { API_BASE } from "@/lib/api";
import { usePlan, isPremium } from "@/lib/plan";

interface Promo { id: number; text: string; link: string }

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

  return (
    <div className="bg-ink text-white">
      <div className="mx-auto flex max-w-7xl items-center justify-center px-6 py-2 text-center text-sm">
        {p.link ? (
          <a href={p.link} target="_blank" rel="noopener sponsored" className="inline-flex max-w-full items-center gap-1.5 truncate font-medium hover:underline">
            <span className="truncate">{p.text}</span><span aria-hidden>→</span>
          </a>
        ) : <span className="truncate font-medium">{p.text}</span>}
      </div>
    </div>
  );
}
