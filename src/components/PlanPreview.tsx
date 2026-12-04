"use client";
// Aperçu local des offres (pour vérification), affiché uniquement avec l'adresse /pro/#apercu.
// Permet de basculer Gratuit / Pro / Entreprise sur CET appareil et de voir les fonctions débloquées.
// Ce n'est pas la vraie activation (qui se fera par code via le serveur Espace Pro).
import { useEffect, useState } from "react";
import { usePlan, setPlanLocal, type Plan } from "@/lib/plan";

export default function PlanPreview() {
  const [show, setShow] = useState(false);
  const plan = usePlan();
  useEffect(() => {
    const check = () => setShow(location.hash === "#apercu");
    check();
    window.addEventListener("hashchange", check);
    return () => window.removeEventListener("hashchange", check);
  }, []);
  if (!show) return null;
  const opts: [Plan, string][] = [["gratuit", "Gratuit"], ["pro", "Pro"], ["entreprise", "Entreprise"]];
  return (
    <section className="mt-10 rounded-2xl border-2 border-dashed border-amber-400 bg-amber-50 p-5">
      <p className="text-sm font-bold uppercase tracking-wide text-amber-800">Aperçu (test) — réservé à l&apos;administrateur</p>
      <p className="mt-1 text-sm text-amber-900">Basculez l&apos;offre sur cet appareil pour vérifier les fonctions débloquées (modèles de carte, personnalisation des factures…). Offre actuelle : <b>{plan}</b>.</p>
      <div className="mt-3 flex flex-wrap gap-2">
        {opts.map(([p, label]) => (
          <button key={p} onClick={() => setPlanLocal(p)} className={`rounded-lg border px-4 py-2 text-sm font-semibold ${plan === p ? "border-amber-600 bg-amber-600 text-white" : "border-amber-400 bg-white text-amber-900"}`}>{label}</button>
        ))}
      </div>
      <p className="mt-3 text-xs text-amber-800">Note : ceci simule l&apos;offre localement, en attendant la mise en ligne du serveur Espace Pro. La vraie activation se fera par code (Mobile Money).</p>
    </section>
  );
}
