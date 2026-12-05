"use client";
import { usePathname } from "next/navigation";

// Conservé pour compatibilité (les CTA de l'accueil l'appellent) — sans effet désormais.
export function reveal() { /* l'accueil reste toujours épuré */ }

// L'accueil reste épuré : le menu et la recherche n'apparaissent jamais sur « / »,
// seulement sur les autres pages (catégories, outils, offres…).
export default function HideOnHome({ children }: { children: React.ReactNode }) {
  const p = usePathname();
  if (p === "/") return null;
  return <>{children}</>;
}

// Pour le bouton Espace Pro : masqué sur l'accueil ET sur la page Espace Pro elle-même (doublon).
export function HideOnHomeAndPro({ children }: { children: React.ReactNode }) {
  const p = usePathname();
  if (p === "/" || p === "/pro" || p.startsWith("/pro/")) return null;
  return <>{children}</>;
}
