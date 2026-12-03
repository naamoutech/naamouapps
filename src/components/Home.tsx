"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { categories, tools, searchTools, toolsIn, toolPath, type CategoryId } from "@/lib/tools";

// Illustrations dessinées pour chaque catégorie (aperçus stylisés des outils)
function Illustration({ id }: { id: CategoryId }) {
  const frame = "relative mx-auto w-full max-w-md rounded-2xl border border-line bg-white p-5 shadow-xl";
  switch (id) {
    case "argent":
      return (
        <div className={frame}>
          <div className="rounded-xl bg-paper p-4 text-2xl font-bold">100 €</div>
          <div className="mt-3 grid grid-cols-2 gap-3 text-sm">
            {[["🌍 FCFA", "65 600"], ["🇬🇳 GNF", "1 011 600"], ["🇳🇬 NGN", "180 400"], ["🇰🇪 KES", "15 000"]].map(([a, b]) => (
              <div key={a} className="rounded-lg bg-brand-soft p-3"><p className="text-xs text-muted">{a}</p><p className="text-lg font-bold text-brand-dark">{b}</p></div>
            ))}
          </div>
        </div>
      );
    case "commerce":
      return (
        <div className={frame}>
          <div className="flex items-start justify-between"><div><div className="h-3 w-24 rounded bg-ink/80" /><div className="mt-2 h-2 w-32 rounded bg-line" /></div><p className="text-xl font-extrabold text-brand">FACTURE</p></div>
          <div className="mt-4 overflow-hidden rounded-lg border border-line text-xs">
            <div className="grid grid-cols-[1fr_40px_80px] bg-brand px-3 py-2 font-semibold text-white"><span>Désignation</span><span>Qté</span><span className="text-right">Montant</span></div>
            {[["Sac de riz 50 kg", "3", "1 350 000"], ["Livraison", "1", "50 000"]].map((r) => <div key={r[0]} className="grid grid-cols-[1fr_40px_80px] border-t border-line px-3 py-2"><span>{r[0]}</span><span>{r[1]}</span><span className="text-right">{r[2]}</span></div>)}
          </div>
          <div className="mt-3 ml-auto w-44 rounded-lg bg-brand px-3 py-2 text-right text-sm font-bold text-white">1 400 000 FCFA</div>
        </div>
      );
    case "gestion":
      return (
        <div className={frame}>
          <div className="grid grid-cols-3 gap-2 text-xs">
            {[["À faire", "#a8a29e", ["Commander le stock"]], ["En cours", "#fe8a02", ["Préparer le devis", "Livraison Kaloum"]], ["Terminé", "#0a4aa3", ["Publier l'annonce"]]].map(([n, c, items]) => (
              <div key={n as string} className="rounded-lg bg-paper p-2">
                <p className="mb-2 font-semibold"><span className="mr-1 inline-block h-2 w-2 rounded-full" style={{ background: c as string }} />{n as string}</p>
                {(items as string[]).map((t, i) => <div key={t} className="mb-1.5 rounded-md border border-line bg-white p-2 shadow-sm">{t}<div className="mt-1.5 h-1.5 rounded-full bg-stone-100"><div className="h-full rounded-full" style={{ width: `${n === "Terminé" ? 100 : n === "En cours" ? 40 + i * 20 : 5}%`, background: c as string }} /></div></div>)}
              </div>
            ))}
          </div>
          <div className="absolute -right-3 -top-3 rounded-full bg-red-600 px-2.5 py-1 text-xs font-bold text-white shadow">🔔 2</div>
        </div>
      );
    case "documents":
      return (
        <div className={`${frame} grid grid-cols-[70px_1fr] gap-0 overflow-hidden p-0`}>
          <div className="bg-brand p-3"><div className="mx-auto h-12 w-12 rounded-full bg-white/80" /><div className="mt-3 space-y-1.5">{[1, 2, 3, 4].map((i) => <div key={i} className="h-1.5 rounded bg-white/60" />)}</div></div>
          <div className="p-4">
            <p className="text-lg font-extrabold">Aïssatou Bah</p><p className="text-sm font-semibold text-brand">Comptable confirmée</p>
            {["PROFIL", "EXPÉRIENCE", "FORMATION"].map((s) => <div key={s} className="mt-3"><p className="border-b border-brand text-[10px] font-bold tracking-widest text-brand">{s}</p><div className="mt-1.5 space-y-1"><div className="h-1.5 w-full rounded bg-line" /><div className="h-1.5 w-4/5 rounded bg-line" /></div></div>)}
          </div>
        </div>
      );
    case "image":
      return (
        <div className={`${frame} grid grid-cols-2 gap-3`}>
          <div className="rounded-xl bg-gradient-to-br from-sky-200 to-emerald-200 p-4"><div className="mx-auto mt-6 h-20 w-16 rounded-t-full bg-amber-700" /><p className="mt-2 text-center text-xs font-semibold text-ink/70">Avant</p></div>
          <div className="rounded-xl p-4" style={{ background: "repeating-conic-gradient(#e7e5e4 0 25%, #fff 0 50%) 0 0 / 14px 14px" }}><div className="mx-auto mt-6 h-20 w-16 rounded-t-full bg-amber-700" /><p className="mt-2 text-center text-xs font-semibold text-ink/70">Après</p></div>
          <div className="col-span-2 flex items-center gap-3 rounded-xl bg-paper p-3"><span className="grid h-10 w-10 place-items-center rounded-lg bg-brand text-lg text-white">✦</span><div><p className="font-bold text-brand">Kadiatou Couture</p><p className="text-[10px] tracking-widest text-muted">L&apos;ÉLÉGANCE SUR MESURE</p></div></div>
        </div>
      );
    case "fichiers":
      return (
        <div className={frame}>
          <div className="relative h-44">
            {["PDF", "DOCX", "XLSX", "DXF"].map((e, i) => (
              <div key={e} className="absolute w-32 rounded-lg border border-line bg-white p-3 shadow-md" style={{ left: `${i * 22}%`, top: `${(i % 2) * 18 + 10}px`, transform: `rotate(${(i - 1.5) * 5}deg)` }}>
                <span className={`rounded px-1.5 py-0.5 text-[10px] font-bold text-white ${["bg-red-600", "bg-blue-600", "bg-green-600", "bg-amber-600"][i]}`}>{e}</span>
                <div className="mt-3 space-y-1.5"><div className="h-1.5 rounded bg-line" /><div className="h-1.5 w-3/4 rounded bg-line" /><div className="h-1.5 w-1/2 rounded bg-line" /></div>
              </div>
            ))}
          </div>
          <div className="mt-2 flex items-center justify-between rounded-lg bg-brand-soft px-3 py-2 text-sm"><span>4,2 Mo → <b>780 Ko</b></span><span className="font-semibold text-brand-dark">−81 %</span></div>
        </div>
      );
    default:
      return (
        <div className={`${frame} grid grid-cols-2 gap-3`}>
          <div className="grid aspect-square place-items-center rounded-xl bg-paper p-3">
            <svg viewBox="0 0 21 21" className="h-full w-full" shapeRendering="crispEdges">
              {[[0, 0], [14, 0], [0, 14]].map(([x, y]) => <g key={`${x}${y}`}><rect x={x} y={y} width="7" height="7" fill="#1c1917" /><rect x={x + 1} y={y + 1} width="5" height="5" fill="#fafaf9" /><rect x={x + 2} y={y + 2} width="3" height="3" fill="#1c1917" /></g>)}
              {Array.from({ length: 120 }, (_, i) => { const x = (i * 7) % 21, y = Math.floor((i * 7) / 21) % 21; const inFinder = (x < 8 && y < 8) || (x > 12 && y < 8) || (x < 8 && y > 12); return !inFinder && (i * 37) % 5 < 2 ? <rect key={i} x={x} y={y} width="1" height="1" fill="#0a4aa3" /> : null; })}
              {Array.from({ length: 441 }, (_, i) => { const x = i % 21, y = Math.floor(i / 21); const inFinder = (x < 8 && y < 8) || (x > 12 && y < 8) || (x < 8 && y > 12); return !inFinder && ((x * 7 + y * 13 + x * y) % 7) < 3 ? <rect key={`m${i}`} x={x} y={y} width="1" height="1" fill="#1c1917" /> : null; })}
            </svg>
          </div>
          <div className="space-y-3">
            <div className="rounded-xl bg-brand-soft p-3"><p className="text-xs text-muted">5 km en miles</p><p className="text-lg font-bold text-brand-dark">3,1069</p></div>
            <div className="rounded-xl bg-paper p-3"><p className="text-xs text-muted">Mots</p><p className="text-lg font-bold">248</p></div>
          </div>
        </div>
      );
  }
}

const POINTS: Record<CategoryId, string[]> = {
  argent: ["Convertir FCFA, naira, cedi, dirham, euro, dollar…", "Calculer la TVA (HT ↔ TTC)", "Simuler les mensualités d'un prêt"],
  commerce: ["Factures, devis, reçus et bons de livraison", "Trouver le bon prix de vente", "Estimer le fret de la Chine vers l'Afrique"],
  gestion: ["Suivre les tâches de l'équipe en pourcentage", "Planning, graphiques et rappels", "Gérer une tontine journalière et ses cartes"],
  documents: ["CV professionnels et lettres de motivation", "Demandes d'emploi, de stage, de congé", "Attestations, bail, vente, procuration"],
  image: ["Créer un logo en quelques clics", "Retirer l'arrière-plan d'une photo en HD", "Réparer les rayures et petits défauts"],
  fichiers: ["Ouvrir PDF, Word, Excel, PowerPoint, plans DXF", "Compresser, fusionner, découper des PDF", "Transformer des photos en PDF"],
  pratique: ["Créer un QR code pour votre boutique", "Convertir les unités en une ligne", "Compter les mots d'un texte"],
};


// Bandeau du héros : chaque cercle de l'image porte une solution (non cliquable, simple vitrine)
const W = 1280, H = 427;
const BUBBLES: [string, string, number, number, number][] = [
  // slug, libellé, centre x, centre y, diamètre (en pixels de l'image d'origine)
  ["facture-rapide", "Factures et reçus", 404, 88, 171],
  ["convertisseur-monnaie", "33 monnaies", 829, 146, 191],
  ["cv-lettre-motivation", "CV et lettre", 214, 144, 132],
  ["detourage-photo", "Détourage photo", 1084, 213, 140],
  ["tontine-journaliere", "Tontine", 281, 362, 150],
  ["lecteur-fichiers", "Lecteur de fichiers", 1025, 378, 132],
  ["lettres-attestations", "Attestations", 99, 233, 107],
  ["qr-code", "QR code", 97, 39, 80],
  ["createur-logo", "Logo", 1107, 32, 100],
  ["lien-whatsapp", "WhatsApp", 566, 56, 58],
  ["fusionner-pdf", "PDF", 1250, 310, 78],
];
function HeroBanner() {
  return (
    <div className="relative mx-auto mt-5 overflow-hidden rounded-2xl shadow-2xl ring-1 ring-white/30" style={{ containerType: "inline-size", width: "min(92%, calc((100svh - 4.2rem - 262px) * 3))" }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/hero-reseau.jpg" alt="" width={W} height={H} className="block h-auto w-full" />
      {/* Écran du téléphone */}
      <div className="absolute flex flex-col items-center justify-center text-center text-white [text-shadow:0_1px_3px_rgba(0,0,0,.45)]" style={{ left: `${585 / W * 100}%`, top: `${78 / H * 100}%`, width: `${117 / W * 100}%`, height: `${215 / H * 100}%` }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo-icon.png" alt="" className="drop-shadow-lg" style={{ width: "4.2cqw", height: "4.2cqw" }} />
        <b style={{ fontSize: "1.25cqw", marginTop: "0.6cqw" }}>NaamouApps</b>
        <span style={{ fontSize: "0.95cqw", opacity: 0.9 }}>23 solutions</span>
      </div>
      {BUBBLES.map(([slug, label, x, y, d]) => {
        const t = tools.find((x) => x.slug === slug); const k = d / W * 100;
        return (
          <div key={slug} className="absolute flex flex-col items-center justify-center text-center text-brand-dark"
            style={{ left: `${x / W * 100}%`, top: `${y / H * 100}%`, width: `${k}%`, transform: "translate(-50%, -50%)" }}>
            <span style={{ fontSize: `${k * 0.3}cqw`, lineHeight: 1 }}>{t?.icon}</span>
            <span className="hidden font-bold leading-tight sm:block" style={{ fontSize: `${Math.max(k * 0.105, 0.95)}cqw`, marginTop: `${k * 0.04}cqw`, maxWidth: "88%" }}>{label}</span>
          </div>
        );
      })}
      {/* Mains et contour du téléphone au premier plan : les textes passent derrière */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/hero-avant.png" alt="" className="pointer-events-none absolute top-0 h-full" style={{ left: `${380 / W * 100}%`, width: `${450 / W * 100}%` }} />
    </div>
  );
}

export default function Home() {
  const [q, setQ] = useState("");
  const results = useMemo(() => (q.trim() ? searchTools(q) : []), [q]);

  return (
    <div className="page-full">
      {/* En-tête : tout tient dans l'écran, l'image occupe l'essentiel du fond bleu */}
      <section className="relative flex min-h-[calc(100svh-4.2rem)] flex-col justify-center overflow-hidden bg-brand px-3 py-6 text-center text-white sm:px-6">
        <div className="pointer-events-none absolute -left-20 -top-20 h-72 w-72 rounded-full bg-white/10" />
        <div className="pointer-events-none absolute -bottom-24 -right-16 h-80 w-80 rounded-full bg-accent/20" />
        <h1 className="relative mx-auto text-3xl font-extrabold leading-tight md:text-4xl xl:text-[2.75rem]">Plusieurs applis, une solution pour chaque problème.</h1>
        <p className="relative mx-auto mt-2 max-w-5xl text-base text-white/90 md:text-lg">Des outils simples pour les particuliers et les entreprises : argent, commerce, documents, images, fichiers… Gratuits, sans inscription, en français.</p>
        <HeroBanner />
        <div className="relative mx-auto mt-5 flex w-full max-w-6xl flex-wrap items-center justify-center gap-3">
          <a href="#solutions" className="rounded-xl bg-accent px-6 py-3 font-bold text-white shadow-lg hover:brightness-110">Explorez, votre solution est sûrement ici ↓</a>
          <Link href="/pro/" className="rounded-xl border border-white/50 px-6 py-3 font-semibold text-white hover:bg-white/10">Espace Pro pour entreprises</Link>
        <div className="relative z-10 w-full sm:w-96">
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Vous cherchez quelque chose de précis ? Ex. : facture, PDF, logo…"
            className="w-full rounded-xl border-0 bg-white px-5 py-3 text-base text-ink shadow-lg outline-none focus:ring-4 focus:ring-accent/50" aria-label="Rechercher une solution" />
          {q && (
            <div className="absolute left-0 right-0 z-20 mt-2 overflow-hidden rounded-xl bg-white text-left text-ink shadow-xl">
              {results.length ? results.slice(0, 6).map((t) => (
                <Link key={t.slug} href={toolPath(t)} className="flex items-center gap-3 border-b border-line px-4 py-3 last:border-0 hover:bg-paper">
                  <span className="text-xl">{t.icon}</span><span><b className="block text-sm">{t.name}</b><span className="text-xs text-muted">{t.short}</span></span>
                </Link>
              )) : <p className="px-4 py-3 text-sm text-muted">Aucune solution trouvée. Parcourez les catégories ci-dessous.</p>}
            </div>
          )}
        </div>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-4 pt-8">
      {/* Chiffres clés */}
      <section className="mt-8 grid grid-cols-2 gap-3 md:grid-cols-4">
        {[["23", "solutions prêtes à l'emploi"], ["0 franc", "gratuit, sans inscription"], ["100 %", "vos fichiers restent chez vous"], ["📱💻", "sur téléphone et ordinateur"]].map(([a, b]) => (
          <div key={b} className="rounded-2xl border border-line bg-white p-5 text-center"><p className="text-2xl font-extrabold text-brand">{a}</p><p className="mt-1 text-sm text-muted">{b}</p></div>
        ))}
      </section>

      {/* Comment ça marche */}
      <section className="mt-16 text-center">
        <h2 className="text-2xl font-extrabold md:text-3xl">Comment ça marche ?</h2>
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {[["1", "Choisissez votre besoin", "Argent, commerce, documents, images… chaque catégorie regroupe les solutions d'un même domaine."], ["2", "Utilisez l'outil", "Pas de compte à créer, pas de logiciel à installer : tout s'ouvre dans votre navigateur."], ["3", "Téléchargez ou partagez", "PDF, image, Word, lien WhatsApp : récupérez votre résultat en un clic."]].map(([n, t, d]) => (
            <div key={n} className="rounded-2xl border border-line bg-white p-6 text-left">
              <span className="grid h-10 w-10 place-items-center rounded-full bg-accent font-bold text-white">{n}</span>
              <h3 className="mt-4 text-lg font-bold">{t}</h3><p className="mt-1 text-muted">{d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Solutions par catégorie */}
      <section id="solutions" className="mt-20 scroll-mt-24">
        <div className="text-center">
          <h2 className="text-2xl font-extrabold md:text-3xl">Nos solutions</h2>
          <p className="mt-2 text-muted">Sept domaines, une même promesse : régler votre problème simplement.</p>
        </div>
        <div className="mt-12 space-y-20">
          {categories.map((c, i) => (
            <div key={c.id} id={c.id} className={`grid scroll-mt-24 items-center gap-10 md:grid-cols-2 ${i % 2 ? "md:[&>*:first-child]:order-2" : ""}`}>
              <div>
                <span className="inline-flex items-center gap-2 rounded-full bg-brand-soft px-3 py-1 text-sm font-semibold text-brand-dark">{c.icon} {toolsIn(c.id).length} solution{toolsIn(c.id).length > 1 ? "s" : ""}</span>
                <h3 className="mt-3 text-2xl font-extrabold md:text-3xl">{c.name}</h3>
                <p className="mt-2 text-lg text-muted">{c.description}</p>
                <ul className="mt-5 space-y-2">
                  {POINTS[c.id].map((p) => <li key={p} className="flex gap-2"><span className="mt-0.5 text-accent">✔</span><span>{p}</span></li>)}
                </ul>
                <Link href={`/${c.id}/`} className="btn mt-6">Découvrir les solutions {c.name} →</Link>
              </div>
              <Illustration id={c.id} />
            </div>
          ))}
        </div>
      </section>

      </div>

      {/* Pourquoi nous */}
      <section className="relative mt-24 overflow-hidden bg-cover bg-center px-3 py-12 sm:px-6 md:py-16" style={{ backgroundImage: "url(/pq-fond.jpg)" }}>
        <div className="relative mx-auto max-w-6xl overflow-hidden rounded-[2rem] bg-white/95 px-6 pb-10 pt-8 shadow-2xl md:px-10">
          <span className="pointer-events-none absolute -bottom-1 -left-1 h-16 w-40 rounded-bl-[2rem] border-b-[6px] border-l-[6px] border-accent" />
          <span className="pointer-events-none absolute -bottom-1 -right-1 h-16 w-40 rounded-br-[2rem] border-b-[6px] border-r-[6px] border-accent" />
          <h2 className="text-center text-3xl font-extrabold text-brand-dark md:text-5xl">Pourquoi <span className="italic">Naamou</span><span className="italic text-accent">Apps</span> ?</h2>
          <div className="mx-auto mt-3 h-1.5 w-40 rounded-full bg-accent" />
          <div className="mt-8 grid gap-10 md:grid-cols-3 md:gap-0 md:divide-x md:divide-line">
            {[
              ["/pq-laptop.png", "Simple et sûr", "Des outils faciles à utiliser, sans inscription, et vos fichiers restent sur votre appareil."],
              ["/pq-apps.png", "Tout-en-un", "Une seule plateforme avec plusieurs outils pour vos besoins quotidiens : documents, argent, commerce, gestion, et plus encore."],
              ["/pq-afrique.svg", "Pensé pour l'Afrique", "Des solutions adaptées aux réalités africaines (Mobile Money, tontine, commerce local…), sans complication ni frais pour chaque outil. Un gain de temps et d'argent pour tous."],
            ].map(([img, t, d]) => (
              <div key={t} className="flex flex-col items-center px-2 text-center md:px-8">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={img} alt="" className="h-36 w-auto object-contain drop-shadow-md" />
                <h3 className="mt-4 text-2xl font-extrabold text-brand-dark">{t}</h3>
                <p className="mt-2 text-[17px] leading-relaxed text-ink/80">{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-4 pb-8">
      {/* Espace Pro */}
      <section className="mt-16 flex flex-col items-start justify-between gap-6 rounded-3xl bg-ink p-8 text-white md:flex-row md:items-center md:p-12">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-accent">Pour les entreprises</p>
          <h2 className="mt-1 text-2xl font-extrabold md:text-3xl">L&apos;Espace Pro arrive bientôt</h2>
          <p className="mt-2 max-w-xl text-white/75">Factures, stock, comptabilité, paie et travail en équipe synchronisé : activez seulement les modules dont votre entreprise a besoin.</p>
        </div>
        <Link href="/pro/" className="rounded-xl bg-accent px-6 py-3 font-bold text-white hover:brightness-110">Devenir entreprise pilote</Link>
      </section>

      {/* Questions fréquentes */}
      <section className="mt-16">
        <h2 className="text-center text-2xl font-extrabold">Questions fréquentes</h2>
        <div className="mx-auto mt-6 max-w-3xl space-y-3">
          {[["C'est vraiment gratuit ?", "Oui. Les outils sont gratuits et sans inscription. Seul l'Espace Pro, destiné aux entreprises, sera payant."],
            ["Mes documents sont-ils envoyés sur internet ?", "Non. Les fichiers, photos et données restent dans votre appareil : c'est lui qui fait le travail."],
            ["Ça marche sur téléphone ?", "Oui, sur téléphone comme sur ordinateur. Vous pouvez même installer NaamouApps comme une application."],
            ["Une solution manque ?", "Écrivez-nous : de nouvelles solutions sont ajoutées régulièrement selon vos besoins."]].map(([q2, a]) => (
            <details key={q2} className="rounded-xl border border-line bg-white p-4"><summary className="cursor-pointer font-semibold">{q2}</summary><p className="mt-2 text-muted">{a}</p></details>
          ))}
        </div>
      </section>
      </div>
    </div>
  );
}
