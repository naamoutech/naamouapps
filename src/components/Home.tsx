"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { categories, searchTools, tools, toolsIn } from "@/lib/tools";
import { load, toggleFavorite } from "@/lib/storage";
import ToolCard from "./ToolCard";

const id = (t: { category: string; slug: string }) => `${t.category}/${t.slug}`;

export default function Home() {
  const [q, setQ] = useState("");
  const [favs, setFavs] = useState<string[]>([]);
  const [recents, setRecents] = useState<string[]>([]);

  useEffect(() => {
    setFavs(load("favoris", []));
    setRecents(load("recents", []));
  }, []);

  const results = useMemo(() => searchTools(q), [q]);
  const pick = (ids: string[]) => ids.map((x) => tools.find((t) => id(t) === x)).filter(Boolean) as typeof tools;

  const star = (t: (typeof tools)[number]) => (
    <button
      onClick={() => setFavs(toggleFavorite(id(t)))}
      className="rounded-md p-1 text-xl leading-none text-muted hover:text-accent"
      aria-label={favs.includes(id(t)) ? "Retirer des favoris" : "Ajouter aux favoris"}
      title={favs.includes(id(t)) ? "Retirer des favoris" : "Ajouter aux favoris"}
    >
      {favs.includes(id(t)) ? "★" : "☆"}
    </button>
  );

  const grid = (list: typeof tools) => (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {list.map((t) => (
        <ToolCard key={id(t)} tool={t} action={star(t)} />
      ))}
    </div>
  );

  return (
    <>
      <section className="rounded-2xl bg-brand px-6 py-12 text-center text-white md:py-16">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo-icon.png" alt="NaamouApps" width={84} height={84} className="mx-auto mb-5 h-20 w-20 drop-shadow-lg" />
        <h1 className="text-3xl font-bold md:text-5xl">Plusieurs applis, une solution pour chaque problème.</h1>
        <p className="mt-3 text-lg text-white/85">Explorez, votre solution est sûrement ici.</p>
        <div className="mx-auto mt-8 max-w-2xl">
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Que voulez-vous faire ? Ex. : PDF, GNF…"
            className="w-full rounded-xl border-0 px-5 py-4 text-lg text-ink shadow-lg outline-none focus:ring-4 focus:ring-accent/50"
            aria-label="Rechercher un outil"
            autoFocus
          />
        </div>
      </section>

      {q ? (
        <section className="mt-10">
          <h2 className="mb-4 text-xl font-bold">
            {results.length ? `${results.length} outil${results.length > 1 ? "s" : ""} trouvé${results.length > 1 ? "s" : ""}` : "Aucun outil trouvé"}
          </h2>
          {results.length ? grid(results) : <p className="text-muted">Essayez un autre mot, ou parcourez les catégories plus bas.</p>}
        </section>
      ) : (
        <>
          {favs.length > 0 && (
            <section className="mt-10">
              <h2 className="mb-4 text-xl font-bold">★ Vos favoris</h2>
              {grid(pick(favs))}
            </section>
          )}
          {recents.length > 0 && (
            <section className="mt-10">
              <h2 className="mb-4 text-xl font-bold">Utilisés récemment</h2>
              {grid(pick(recents).slice(0, 4))}
            </section>
          )}
        </>
      )}

      {!q && (
        <nav className="mt-10 flex flex-wrap gap-2" aria-label="Catégories">
          {categories.map((c) => (
            <a key={c.id} href={`#${c.id}`} className="rounded-full border border-line bg-white px-4 py-2 text-sm font-medium hover:border-brand hover:text-brand">
              {c.icon} {c.name} <span className="text-muted">({toolsIn(c.id).length})</span>
            </a>
          ))}
        </nav>
      )}

      {!q && categories.map((c) => (
        <section key={c.id} id={c.id} className="mt-12 scroll-mt-24">
          <div className="mb-4 flex items-end justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold">{c.icon} {c.name}</h2>
              <p className="text-sm text-muted">{c.description}</p>
            </div>
            <Link href={`/${c.id}/`} className="shrink-0 text-sm font-medium text-brand hover:underline">Voir la catégorie →</Link>
          </div>
          {grid(toolsIn(c.id))}
        </section>
      ))}

      <section className="mt-12 flex flex-col items-start justify-between gap-4 rounded-2xl border border-line bg-white p-6 md:flex-row md:items-center">
        <div>
          <h2 className="text-xl font-bold">Vous êtes une entreprise ?</h2>
          <p className="mt-1 text-muted">Factures, stock, comptabilité, paie : l'Espace Pro arrive, avec des modules à la carte.</p>
        </div>
        <Link href="/pro/" className="btn">Découvrir l'Espace Pro</Link>
      </section>
    </>
  );
}
