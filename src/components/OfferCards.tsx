"use client";
import { useState } from "react";
import Link from "next/link";

interface Offer { name: string; price: string; per: string; tag?: string; highlight?: boolean; cta: string; href: string; features: string[] }

const OFFERS: Offer[] = [
  {
    name: "Gratuit", price: "0", per: "pour toujours", cta: "Commencer gratuitement", href: "/",
    features: [
      "Tous les outils de base",
      "Sans inscription, sans compte",
      "Vos fichiers restent sur votre appareil",
      "Données effacées quand vous quittez le site",
      "1 modèle de facture · 3 modèles de carte de visite",
      "Export PDF des résultats",
      "Recherche par la voix",
      "Avec bannières publicitaires",
    ],
  },
  {
    name: "Pro", price: "20 000", per: "GNF / mois", tag: "Le plus choisi", highlight: true, cta: "Choisir Pro", href: "#compte",
    features: [
      "Tout le gratuit, sans aucune publicité",
      "Les 50 modèles de factures, reçus et devis",
      "Tous les modèles de cartes de visite",
      "Tous les visuels, flyers et logos",
      "Les 2 modèles de bulletin de paie",
      "En-tête, pied de page et logo personnalisés sur vos documents",
      "1 utilisateur · 2 appareils (téléphone + ordinateur)",
      "Vos données sauvegardées et synchronisées entre vos appareils",
      "Historique conservé : clients, caisse, factures impayées…",
      "Billetterie, badges, tirages et discours sans limite",
      "Support par e-mail",
      "Sans engagement, payable au mois",
    ],
  },
  {
    name: "Entreprise", price: "25 000", per: "GNF / utilisateur / mois", cta: "Choisir Entreprise", href: "#compte",
    features: [
      "Tout le Pro, pour toute l'équipe",
      "Un compte par membre de l'équipe",
      "2 appareils par utilisateur",
      "Gestion des appareils : ajouter ou retirer",
      "Activation par code pour chaque membre",
      "Facturation mensuelle groupée",
      "Historique partagé par l'équipe",
      "Priorité au support",
    ],
  },
];

const SHOWN = 5;

function Card({ o }: { o: Offer }) {
  const [open, setOpen] = useState(false);
  const hidden = o.features.length - SHOWN;
  const list = open ? o.features : o.features.slice(0, SHOWN);
  return (
    <div className={`relative flex h-full flex-col rounded-2xl border bg-white p-6 ${o.highlight ? "border-brand shadow-xl md:-mt-2 md:mb-2 ring-2 ring-brand/20" : "border-line shadow-sm"}`}>
      {o.tag && <span className="absolute -top-3 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-brand px-3 py-1 text-xs font-bold text-white">{o.tag}</span>}
      <h2 className="text-xl font-extrabold">{o.name}</h2>
      <div className="mt-2 flex items-end gap-1"><span className="text-3xl font-extrabold text-brand-dark">{o.price}</span><span className="pb-1 text-sm text-muted">{o.per}</span></div>
      <ul className="mt-5 flex-1 space-y-2 text-sm">
        {list.map((f) => <li key={f} className="flex gap-2"><span className="mt-0.5 shrink-0 text-accent">✔</span><span>{f}</span></li>)}
      </ul>
      {hidden > 0 && (
        <button type="button" onClick={() => setOpen((v) => !v)} className="mt-3 self-start text-sm font-semibold text-brand hover:underline">
          {open ? "Voir moins ▲" : `Voir plus (${hidden}) ▾`}
        </button>
      )}
      <Link href={o.href} className={`mt-6 rounded-xl px-5 py-3 text-center font-bold ${o.highlight ? "bg-brand text-white hover:brightness-110" : "border border-line hover:bg-paper"}`}>{o.cta}</Link>
    </div>
  );
}

export default function OfferCards() {
  return (
    <section className="mt-8 grid items-start gap-5 md:grid-cols-3">
      {OFFERS.map((o) => <Card key={o.name} o={o} />)}
    </section>
  );
}
