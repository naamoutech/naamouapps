"use client";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { track } from "@/lib/track";

// Enregistre une vue de page à chaque changement d'adresse (anonyme).
export default function Analytics() {
  const path = usePathname();
  useEffect(() => { track("page", path || "/"); }, [path]);
  return null;
}
