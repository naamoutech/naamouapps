import Link from "next/link";
import EspacePro from "@/components/EspacePro";
import PlanPreview from "@/components/PlanPreview";
import OfferCards from "@/components/OfferCards";
import HideWhenPro from "@/components/HideWhenPro";

export const metadata = { title: "Offres — Espace Pro", description: "Gratuit, Pro et Entreprise : des outils professionnels pour les entreprises, en français, en GNF, sécurisés et disponibles." };

export default function ProPage() {
  return (
    <>
      <HideWhenPro>
        <section className="rounded-2xl bg-ink px-6 py-10 text-center text-white md:px-12 md:py-14">
          <p className="text-sm font-semibold uppercase tracking-wide text-accent">Espace Pro</p>
          <h1 className="mt-2 text-3xl font-bold md:text-4xl">Des outils pros pour faire tourner votre business</h1>
          <p className="mx-auto mt-3 max-w-2xl text-white/80">Choisissez votre offre. Paiement par Mobile Money, activation par code. Sans engagement : vous payez au mois.</p>
        </section>

        <OfferCards />

        <section className="mt-6 grid gap-3 sm:grid-cols-3">
          {[["🔒", "Sécurisé", "Mots de passe chiffrés, connexion par jeton, vos données sur votre propre serveur."], ["📶", "Disponible hors-ligne", "Les outils s'ouvrent dans le navigateur, même quand la connexion coupe."], ["🇬🇳", "Pensé pour vous", "En français, en GNF, paiement Mobile Money, support par e-mail."]].map(([i, t, d]) => (
            <div key={t} className="rounded-xl bg-brand-soft p-5"><div className="text-2xl">{i}</div><h3 className="mt-1 font-semibold text-brand-dark">{t}</h3><p className="mt-1 text-sm text-ink/80">{d}</p></div>
          ))}
        </section>
      </HideWhenPro>

      <section id="compte" className="mt-12 scroll-mt-24">
        <h2 className="mb-4 text-2xl font-extrabold">Votre Espace Pro</h2>
        <EspacePro />
      </section>

      <HideWhenPro>
        <p className="mt-10 text-center text-muted">Pas besoin de compte pour les outils gratuits — <Link href="/" className="font-medium text-brand underline">commencer maintenant</Link>.</p>
        <PlanPreview />
      </HideWhenPro>
    </>
  );
}
