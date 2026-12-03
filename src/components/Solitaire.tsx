"use client";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

// Mode « Solitaire » : NaamouApps se réduit en barre en bas de l'écran et seul l'outil s'affiche.
// Le bouton « Ensemble » (ou la touche Échap) rétablit la page complète.
export default function Solitaire({ name, icon }: { name: string; icon: string }) {
  const [solo, setSolo] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    if (params.get("solitaire") === "1") setSolo(true);
  }, []);

  useEffect(() => {
    document.body.classList.toggle("solitaire", solo);
    const url = new URL(location.href);
    if (solo) url.searchParams.set("solitaire", "1"); else url.searchParams.delete("solitaire");
    history.replaceState(null, "", url.toString());
    if (solo) window.scrollTo({ top: 0 });
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape" && solo) setSolo(false); };
    window.addEventListener("keydown", onKey);
    return () => { window.removeEventListener("keydown", onKey); document.body.classList.remove("solitaire"); };
  }, [solo]);

  return (
    <>
      <button onClick={() => setSolo(true)} className="btn-ghost hidden md:inline-flex" title="Afficher seulement cet outil">🗗 Solitaire</button>
      {solo && createPortal(
        <div className="fixed bottom-3 left-1/2 z-50 flex -translate-x-1/2 items-center gap-3 rounded-full border border-line bg-white/95 py-1.5 pl-2 pr-1.5 shadow-xl backdrop-blur">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo-icon.png" alt="" className="h-7 w-7" />
          <span className="hidden text-sm font-bold sm:inline"><span className="text-brand-dark">Naamou</span><span className="text-accent">Apps</span></span>
          <span className="flex max-w-[40vw] items-center gap-1 truncate text-sm text-muted">{icon.startsWith("/") ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={icon} alt="" className="h-5 w-5 object-contain" /> : <span>{icon}</span>} {name}</span>
          <button onClick={() => setSolo(false)} className="rounded-full bg-brand px-4 py-1.5 text-sm font-semibold text-white hover:bg-brand-dark" title="Rétablir la page complète (Échap)">🗖 Ensemble</button>
        </div>,
        document.body
      )}
    </>
  );
}
