"use client";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

const KEY = "naamou_entered"; // hors préfixe "naamouapps:" (échappe au purge invité)

export function isEntered(): boolean {
  try { return !!localStorage.getItem(KEY); } catch { return true; }
}
// Révèle le menu + la recherche (clic sur « Explorez… » ou « Espace Pro »).
export function reveal() {
  try { localStorage.setItem(KEY, "1"); } catch { /* */ }
  if (typeof window !== "undefined") window.dispatchEvent(new Event("naamou-enter"));
}

function useRevealed(): boolean {
  const [on, setOn] = useState(false); // défaut masqué : l'accueil statique sort épuré, sans clignotement
  useEffect(() => {
    setOn(isEntered());
    const h = () => setOn(isEntered());
    window.addEventListener("naamou-enter", h);
    window.addEventListener("storage", h);
    return () => { window.removeEventListener("naamou-enter", h); window.removeEventListener("storage", h); };
  }, []);
  return on;
}

// Sur l'accueil (première visite), masque son contenu jusqu'au clic sur un CTA.
export default function HideOnHome({ children }: { children: React.ReactNode }) {
  const p = usePathname();
  const revealed = useRevealed();
  if (p === "/" && !revealed) return null;
  return <>{children}</>;
}
