"use client";
import { useEffect, useRef, useState } from "react";
import { usePlan, isPremium } from "@/lib/plan";

// Facturation Pro : 50 modèles de factures, devis, proforma et reçus de caisse.
// L'application (autonome, dans /public/facturation) est pilotée par l'abonnement du site.
// Gratuit : 5 modèles de facture + 1 reçu, téléchargement PDF et signature électronique.
// Pro : 50 modèles, logo, en-tête/pied de page, cachet, export PDF + e-mail + WhatsApp.
export default function Facturation() {
  const plan = usePlan();
  const pro = isPremium(plan);
  const ref = useRef<HTMLIFrameElement>(null);
  const [h, setH] = useState(1400);

  // Hauteur généreuse ; l'app gère son propre défilement interne.
  useEffect(() => {
    const fit = () => setH(Math.max(1200, window.innerHeight - 160));
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, []);

  return (
    <div className="space-y-3">
      {!pro && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
          Version gratuite : 5 modèles de facture + 1 reçu, téléchargement PDF et signature.{" "}
          <a href="/pro/" className="font-semibold underline">Passez à Pro</a> pour 50 modèles, logo, en-tête/pied de page, cachet, envoi par e-mail et WhatsApp.
        </div>
      )}
      <iframe
        ref={ref}
        src={`/facturation/app.html?pro=${pro ? "1" : "0"}`}
        title="Facturation Pro"
        className="w-full rounded-xl border border-line bg-white"
        style={{ height: h }}
      />
    </div>
  );
}
