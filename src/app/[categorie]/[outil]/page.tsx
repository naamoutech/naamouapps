import Link from "next/link";
import { notFound } from "next/navigation";
import { getCategory, getTool, tools, toolPath, LEGACY_TOOLS } from "@/lib/tools";
import Redirect from "@/components/Redirect";
import ToolShell from "@/components/ToolShell";

export const dynamicParams = false;
export const generateStaticParams = () => [...tools.map((t) => ({ categorie: t.category, outil: t.slug })), ...LEGACY_TOOLS.map(([categorie, outil]) => ({ categorie, outil }))];

type P = { params: Promise<{ categorie: string; outil: string }> };

export async function generateMetadata({ params }: P) {
  const { categorie, outil } = await params;
  const t = getTool(categorie, outil);
  return t ? { title: `${t.name} — gratuit, sans inscription`, description: t.description } : {};
}

export default async function ToolPage({ params }: P) {
  const { categorie, outil } = await params;
  const t = getTool(categorie, outil);
  if (!t) {
    const moved = tools.find((x) => x.slug === outil);
    if (moved) return <Redirect to={toolPath(moved)} />;
    notFound();
  }
  const c = getCategory(t.category)!;
  return (
    <>
      <nav className="hide-solo text-sm text-muted">
        <Link href="/" className="hover:text-brand">Accueil</Link> /{" "}
        <Link href={`/${c.id}/`} className="hover:text-brand">{c.name}</Link> / {t.name}
      </nav>
      <ToolShell id={`${t.category}/${t.slug}`} name={t.name} icon={t.icon} description={t.description} />
    </>
  );
}
