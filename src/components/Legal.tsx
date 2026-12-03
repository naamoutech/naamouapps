import Link from "next/link";

// Mise en page commune des pages légales
export function Legal({ title, updated, children }: { title: string; updated: string; children: React.ReactNode }) {
  return (
    <article className="mx-auto max-w-3xl rounded-2xl border border-line bg-white p-6 md:p-10">
      <nav className="text-sm text-muted"><Link href="/" className="hover:text-brand">Accueil</Link> / {title}</nav>
      <h1 className="mt-3 text-3xl font-extrabold text-brand-dark">{title}</h1>
      <p className="mt-1 text-sm text-muted">Dernière mise à jour : {updated}</p>
      <div className="legal mt-6 space-y-4 leading-relaxed text-ink/85">{children}</div>
      <p className="mt-10 border-t border-line pt-4 text-sm text-muted">
        Voir aussi : <Link href="/conditions-utilisation/" className="text-brand hover:underline">Conditions d&apos;utilisation</Link> ·{" "}
        <Link href="/confidentialite/" className="text-brand hover:underline">Politique de confidentialité</Link>
      </p>
    </article>
  );
}
export const H = ({ children }: { children: React.ReactNode }) => <h2 className="pt-4 text-xl font-bold text-ink">{children}</h2>;
