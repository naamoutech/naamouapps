import Link from "next/link";
import EspacePro from "@/components/EspacePro";
import PlanPreview from "@/components/PlanPreview";

export const metadata = { title: "Offres — Espace Pro", description: "Gratuit, Pro et Entreprise : des outils professionnels pour les entreprises, en français, en GNF, sécurisés et disponibles." };

interface Offer { name: string; price: string; per: string; tag?: string; highlight?: boolean; cta: string; href: string; features: string[]; note?: string }
const OFFERS: Offer[] = [
  { name: "Gratuit", price: "0", per: "pour toujours", cta: "Commencer gratuitement", href: "/",
    features: ["Tous les outils de base", "Sans inscription", "Vos fichiers restent sur l'appareil", "1 modèle de facture · 3 modèles de carte", "Avec bannières publicitaires"] },
  { name: "Pro", price: "20 000", per: "GNF / mois", tag: "Le plus choisi", highlight: true, cta: "Choisir Pro", href: "#compte",
    features: ["Tout le gratuit, sans publicité", "Tous les modèles (50 factures, cartes, visuels)", "En-tête, pied de page et logo personnalisés", "1 utilisateur · 2 appareils (téléphone + ordinateur)", "Support par e-mail"] },
  { name: "Entreprise", price: "25 000", per: "GNF / utilisateur / mois", cta: "Choisir Entreprise", href: "#compte",
    features: ["Tout le Pro, pour plusieurs utilisateurs", "Un compte par membre de l'équipe", "2 appareils par utilisateur", "Facturation mensuelle", "Priorité au support"] },
];

export default function ProPage() {
  return (
    <>
      <section className="rounded-2xl bg-ink px-6 py-10 text-center text-white md:px-12 md:py-14">
        <p className="text-sm font-semibold uppercase tracking-wide text-accent">Espace Pro</p>
        <h1 className="mt-2 text-3xl font-bold md:text-4xl">Des outils pros pour faire tourner votre business</h1>
        <p className="mx-auto mt-3 max-w-2xl text-white/80">Choisissez votre offre. Paiement par Mobile Money, activation par code. Sans engagement : vous payez au mois.</p>
      </section>

      <section className="mt-8 grid items-start gap-5 md:grid-cols-3">
        {OFFERS.map((o) => (
          <div key={o.name} className={`relative flex h-full flex-col rounded-2xl border bg-white p-6 ${o.highlight ? "border-brand shadow-xl md:-mt-2 md:mb-2 ring-2 ring-brand/20" : "border-line shadow-sm"}`}>
            {o.tag && <span className="absolute -top-3 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-brand px-3 py-1 text-xs font-bold text-white">{o.tag}</span>}
            <h2 className="text-xl font-extrabold">{o.name}</h2>
            <div className="mt-2 flex items-end gap-1"><span className="text-3xl font-extrabold text-brand-dark">{o.price}</span><span className="pb-1 text-sm text-muted">{o.per}</span></div>
            <ul className="mt-5 flex-1 space-y-2 text-sm">
              {o.features.map((f) => <li key={f} className="flex gap-2"><span className="mt-0.5 shrink-0 text-accent">✔</span><span>{f}</span></li>)}
            </ul>
            <Link href={o.href} className={`mt-6 rounded-xl px-5 py-3 text-center font-bold ${o.highlight ? "bg-brand text-white hover:brightness-110" : "border border-line hover:bg-paper"}`}>{o.cta}</Link>
          </div>
        ))}
      </section>

      <section className="mt-6 grid gap-3 sm:grid-cols-3">
        {[["🔒", "Sécurisé", "Mots de passe chiffrés, connexion par jeton, vos données sur votre propre serveur."], ["📶", "Disponible hors-ligne", "Les outils s'ouvrent dans le navigateur, même quand la connexion coupe."], ["🇬🇳", "Pensé pour vous", "En français, en GNF, paiement Mobile Money, support par e-mail."]].map(([i, t, d]) => (
          <div key={t} className="rounded-xl bg-brand-soft p-5"><div className="text-2xl">{i}</div><h3 className="mt-1 font-semibold text-brand-dark">{t}</h3><p className="mt-1 text-sm text-ink/80">{d}</p></div>
        ))}
      </section>

      <section id="compte" className="mt-12 scroll-mt-24">
        <h2 className="mb-4 text-2xl font-extrabold">Votre Espace Pro</h2>
        <EspacePro />
      </section>

      <p className="mt-10 text-center text-muted">Pas besoin de compte pour les outils gratuits — <Link href="/" className="font-medium text-brand underline">commencer maintenant</Link>.</p>
      <PlanPreview />
    </>
  );
}
