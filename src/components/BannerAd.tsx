"use client";
// Bannière publicitaire (pub maison, vendue par l'éditeur). Cachée pour Pro/Entreprise.
// Affiche les bannières actives du serveur ; sinon, un espace « à vendre ».
import { useEffect, useState } from "react";
import { API_BASE } from "@/lib/api";
import { usePlan, isPremium } from "@/lib/plan";

interface Ad { id: number; title: string; image: string; link: string }

export default function BannerAd() {
  const premium = isPremium(usePlan());
  const [ads, setAds] = useState<Ad[]>([]);
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    try { if (sessionStorage.getItem("naamouapps:adhide") === "1") setHidden(true); } catch { /* */ }
    if (!API_BASE) return;
    fetch(API_BASE + "/ads").then((r) => r.ok ? r.json() : { ads: [] }).then((d) => setAds(Array.isArray(d.ads) ? d.ads : [])).catch(() => {});
  }, []);
  if (premium || hidden) return null;
  const close = () => { setHidden(true); try { sessionStorage.setItem("naamouapps:adhide", "1"); } catch { /* */ } };
  const ad = ads.length ? ads[Math.floor(Math.random() * ads.length)] : null;

  return (
    <div className="relative my-4 overflow-hidden rounded-xl border border-line bg-paper">
      <span className="absolute left-2 top-1 z-10 text-[9px] uppercase tracking-wide text-muted">Publicité</span>
      <button onClick={close} aria-label="Fermer" className="absolute right-1.5 top-1 z-10 text-muted hover:text-ink">✕</button>
      {ad ? (
        <a href={ad.link || "#"} target="_blank" rel="noopener sponsored" className="block">
          {ad.image
            ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={ad.image} alt={ad.title || "Publicité"} className="mx-auto block max-h-28 w-full object-contain" />
            : <div className="px-4 py-5 text-center font-semibold text-brand-dark">{ad.title}</div>}
        </a>
      ) : (
        <a href="mailto:contact@naamougroup.com?subject=R%C3%A9server%20un%20espace%20publicitaire" className="flex items-center justify-center gap-2 px-4 py-4 text-center text-sm">
          <span className="text-lg">📢</span><span><b className="text-brand-dark">Votre publicité ici.</b> <span className="text-muted">Espace à réserver : contact@naamougroup.com</span></span>
        </a>
      )}
    </div>
  );
}
