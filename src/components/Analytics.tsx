"use client";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { track } from "@/lib/track";
import { refreshMe } from "@/lib/account";

// Enregistre une vue de page (anonyme) et met à jour l'état du compte au chargement.
export default function Analytics() {
  const path = usePathname();
  useEffect(() => { track("page", path || "/"); }, [path]);
  useEffect(() => { refreshMe().catch(() => {}); }, []);
  return null;
}
