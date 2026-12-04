import Link from "next/link";
import PlanPreview from "@/components/PlanPreview";

export const metadata = { title: "Espace Pro — gestion modulaire pour PME", description: "Factures, stock, comptabilité SYSCOHADA, paie : activez seulement les modules dont votre entreprise a besoin." };

const modules = [
  { icon: "🧾", name: "Factures et devis", text: "Devis, factures, reçus dans votre monnaie, suivi des paiements." },
  { icon: "📦", name: "Stock", text: "Entrées, sorties, alertes de rupture, inventaire." },
  { icon: "📊", name: "Comptabilité SYSCOHADA", text: "Journal, grand livre, bilan, pour les 17 pays de l'espace OHADA." },
  { icon: "👥", name: "Paie", text: "Bulletins de salaire, cotisations, historique." },
];

export default function ProPage() {
  return (
    <>
      <section className="rounded-2xl bg-ink px-6 py-12 text-white md:px-12">
        <p className="text-sm font-semibold uppercase tracking-wide text-accent">Bientôt disponible</p>
        <h1 className="mt-2 text-3xl font-bold md:text-4xl">L'Espace Pro pour les entreprises</h1>
        <p className="mt-3 max-w-2xl text-white/80">
          Un seul compte pour toute l'équipe. Vous activez seulement les modules utiles, et vous continuez à travailler même pendant une coupure d'internet.
        </p>
        <a href="mailto:contact@naamougroup.com?subject=Espace%20Pro%20NaamouApps" className="btn mt-6">Devenir entreprise pilote</a>
      </section>
      <section className="mt-10 grid gap-4 sm:grid-cols-2">
        {modules.map((m) => (
          <div key={m.name} className="card p-5">
            <span className="text-3xl">{m.icon}</span>
            <h2 className="mt-2 font-semibold">{m.name}</h2>
            <p className="mt-1 text-sm text-muted">{m.text}</p>
          </div>
        ))}
      </section>
      <section className="mt-10 grid gap-4 md:grid-cols-3">
        {[
          ["À la carte", "Payez seulement les modules que vous utilisez, au mois."],
          ["Hors-ligne", "Saisie possible pendant les coupures, synchronisée au retour d'internet."],
          ["Sur ordinateur et téléphone", "Installez l'appli sur vos postes et vos téléphones."],
        ].map(([t, d]) => (
          <div key={t} className="rounded-xl bg-brand-soft p-5">
            <h3 className="font-semibold text-brand-dark">{t}</h3>
            <p className="mt-1 text-sm text-muted">{d}</p>
          </div>
        ))}
      </section>
      <p className="mt-10 text-center text-muted">
        En attendant, utilisez nos <Link href="/" className="font-medium text-brand underline">outils gratuits</Link>.
      </p>
      <PlanPreview />
    </>
  );
}
