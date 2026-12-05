"use client";
// Bannière publicitaire fine dans l'en-tête (pub maison). Cachée pour Pro/Entreprise.
import { useEffect, useState } from "react";
import { API_BASE } from "@/lib/api";
import { usePlan, isPremium } from "@/lib/plan";

interface Ad { id: number; title: string; image: string; link: string }

export default function HeaderBanner() {
  const premium = isPremium(usePlan());
  const [ads, setAds] = useState<Ad[]>([]);
  useEffect(() => {
    if (!API_BASE) return;
    fetch(API_BASE + "/ads").then((r) => r.ok ? r.json() : { ads: [] }).then((d) => setAds(Array.isArray(d.ads) ? d.ads : [])).catch(() => {});
  }, []);
  if (premium) return null;
  const ad = ads.length ? ads[Math.floor(Math.random() * ads.length)] : null;

  return (
    <div className="relative mx-2 hidden h-10 min-w-0 flex-1 items-center overflow-hidden rounded-lg border border-line bg-paper 2xl:flex">
      <span className="absolute left-2 top-0.5 z-10 text-[8px] uppercase tracking-wide text-muted">Publicité</span>
      {ad ? (
        <a href={ad.link || "#"} target="_blank" rel="noopener sponsored" className="flex h-full w-full items-center justify-center">
          {ad.image
            ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={ad.image} alt={ad.title || "Publicité"} className="mx-auto block h-full w-full object-contain" />
            : <span className="truncate px-3 text-sm font-semibold text-brand-dark">{ad.title}</span>}
        </a>
      ) : (
        <a href="mailto:contact@naamougroup.com?subject=R%C3%A9server%20un%20espace%20publicitaire" className="flex h-full w-full items-center justify-center gap-2 px-3 text-center text-xs">
          <span>📢</span><span className="truncate"><b className="text-brand-dark">Votre publicité ici.</b> <span className="text-muted">contact@naamougroup.com</span></span>
        </a>
      )}
    </div>
  );
}
