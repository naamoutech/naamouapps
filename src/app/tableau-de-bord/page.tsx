import Dashboard from "@/components/Dashboard";

export const metadata = { title: "Tableau de bord", description: "Mesure d'audience de NaamouApps : visiteurs, pages vues, outils les plus utilisés.", robots: { index: false } };

export default function DashboardPage() {
  return (
    <>
      <section className="mb-6">
        <h1 className="text-2xl font-bold sm:text-3xl">📊 Tableau de bord</h1>
        <p className="mt-2 max-w-2xl text-sm text-muted">Mesure d&apos;audience du site : visiteurs, pages vues, outils les plus utilisés, mobile/ordinateur. Données anonymes, sur votre propre serveur.</p>
      </section>
      <Dashboard />
    </>
  );
}
