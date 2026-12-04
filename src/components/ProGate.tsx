"use client";
// Affiche une fonctionnalité réservée aux offres Pro / Entreprise.
// Gratuit : le bloc reste visible mais grisé, non modifiable, avec un petit « Pro »
// et un lien vers les offres. Pro / Entreprise : le bloc fonctionne normalement.
import Link from "next/link";
import { ReactNode } from "react";
import { usePlan, isPremium } from "@/lib/plan";

export function ProBadge() {
  return (
    <span className="ml-1 inline-flex items-center rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-amber-800">
      Pro
    </span>
  );
}

export function ProGate({ label, children }: { label?: string; children: ReactNode }) {
  const plan = usePlan();
  if (isPremium(plan)) return <>{children}</>;
  return (
    <div className="relative">
      <div className="pointer-events-none select-none opacity-50 blur-[0.5px]" aria-hidden>
        {children}
      </div>
      <Link
        href="/pro/"
        className="absolute inset-0 flex flex-col items-center justify-center gap-1 rounded-lg bg-white/70 text-center text-sm backdrop-blur-[1px]"
      >
        <span className="font-semibold text-ink">🔒 {label || "Réservé aux offres Pro / Entreprise"}</span>
        <span className="text-xs text-brand underline">Voir les offres</span>
      </Link>
    </div>
  );
}
