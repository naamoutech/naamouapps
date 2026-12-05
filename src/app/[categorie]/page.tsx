import Link from "next/link";
import { notFound } from "next/navigation";
import { categories, getCategory, toolsIn, featuredIn, otherIn, LEGACY_CATEGORIES } from "@/lib/tools";
import Redirect from "@/components/Redirect";
import ToolCard from "@/components/ToolCard";

export const dynamicParams = false;
export const generateStaticParams = () => [...categories.map((c) => c.id), ...Object.keys(LEGACY_CATEGORIES)].map((categorie) => ({ categorie }));

export async function generateMetadata({ params }: { params: Promise<{ categorie: string }> }) {
  const c = getCategory((await params).categorie);
  return c ? { title: `${c.name} — outils gratuits`, description: c.description } : {};
}

export default async function CategoryPage({ params }: { params: Promise<{ categorie: string }> }) {
  const id = (await params).categorie;
  if (id in LEGACY_CATEGORIES) return <Redirect to={LEGACY_CATEGORIES[id] ? `/${LEGACY_CATEGORIES[id]}/` : "/#solutions"} />;
  const c = getCategory(id);
  if (!c) notFound();
  return (
    <>
      <nav className="text-sm text-muted">
        <Link href="/" className="hover:text-brand">Accueil</Link> / {c.name}
      </nav>
      <h1 className="mt-3 flex items-center gap-3 text-3xl font-bold">
        <span>{c.icon}</span> {c.name}
      </h1>
      <p className="mt-2 text-muted">{c.description}</p>
      {(() => {
        const feat = featuredIn(c.id);
        const rest = otherIn(c.id);
        if (feat.length === 0) return (
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {toolsIn(c.id).map((t) => <ToolCard key={t.slug} tool={t} />)}
          </div>
        );
        return (
          <>
            <h2 className="mt-8 flex items-center gap-2 text-lg font-bold text-brand-dark">⭐ Les plus utilisés</h2>
            <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {feat.map((t) => <ToolCard key={t.slug} tool={t} />)}
            </div>
            {rest.length > 0 && (
              <>
                <h2 className="mt-10 text-lg font-bold">Tous les outils</h2>
                <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {rest.map((t) => <ToolCard key={t.slug} tool={t} />)}
                </div>
              </>
            )}
          </>
        );
      })()}
    </>
  );
}
