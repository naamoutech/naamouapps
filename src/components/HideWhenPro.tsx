"use client";
// Masque son contenu (les offres) quand l'utilisateur a un abonnement Pro/Entreprise actif.
import { useEffect, useState } from "react";
import * as acc from "@/lib/account";

export default function HideWhenPro({ children }: { children: React.ReactNode }) {
  const [pro, setPro] = useState(false);
  useEffect(() => {
    const s = acc.getStatus();
    if (s?.isPro) setPro(true);
    acc.refreshMe().then((st) => setPro(!!st?.isPro)).catch(() => {});
  }, []);
  if (pro) return null;
  return <>{children}</>;
}
