"use client";
import { useEffect, useState } from "react";
import { load, save } from "@/lib/storage";

// Générateur de discours et annonces cérémonielles (mariage, remerciements, MC…).
type Kind = "mariage" | "remerciement" | "mc" | "officielle" | "bapteme";
interface Data { kind: Kind; orateur: string; occasion: string; sujets: string; message: string }
const DEF: Data = { kind: "mariage", orateur: "", occasion: "", sujets: "", message: "" };
const KINDS: [Kind, string][] = [["mariage", "Discours de mariage"], ["remerciement", "Remerciements"], ["mc", "Introduction (MC)"], ["officielle", "Annonce officielle"], ["bapteme", "Baptême"]];

function build(d: Data): string {
  const O = d.orateur || "je", S = d.sujets || "les mariés", E = d.occasion || "cette cérémonie", M = d.message ? `\n\n${d.message}` : "";
  switch (d.kind) {
    case "mariage": return `Mesdames et Messieurs, chers invités,\n\nC'est avec une immense joie que ${O === "je" ? "je prends" : `${O} prend`} la parole en ce jour si spécial pour célébrer l'union de ${S}. Que leur amour grandisse chaque jour, et que cette maison soit remplie de bonheur, de patience et de bénédictions.${M}\n\nLevons nos verres à ${S} : félicitations et tous nos vœux de bonheur !`;
    case "remerciement": return `Chers parents, amis et invités,\n\nAu nom de ${S || "toute la famille"}, ${O === "je" ? "je tiens" : `${O} tient`} à vous remercier du fond du cœur pour votre présence et votre soutien à ${E}. Votre amitié et votre affection nous honorent.${M}\n\nQue Dieu vous le rende au centuple. Merci à toutes et à tous.`;
    case "mc": return `Bonsoir à toutes et à tous, et bienvenue à ${E} !\n\nJe suis ${d.orateur || "votre maître de cérémonie"}, et j'aurai le plaisir de vous accompagner tout au long de ce moment. Installez-vous bien, détendez-vous, et préparons-nous à vivre ensemble une soirée mémorable.${M}\n\nSans plus attendre, place au programme !`;
    case "officielle": return `Mesdames et Messieurs,\n\n${d.orateur ? d.orateur + " a" : "Nous avons"} l'honneur de vous informer que ${E}. Nous vous prions de bien vouloir prendre note des informations communiquées et vous remercions de votre attention.${M}\n\nFait pour servir et valoir ce que de droit.`;
    case "bapteme": return `Chers parents, familles et amis,\n\nC'est dans la joie que nous nous réunissons pour célébrer le baptême de ${S || "notre enfant"}. Que sa vie soit longue, heureuse et bénie, entourée de l'amour des siens.${M}\n\nMerci à tous d'être présents pour partager ce bonheur avec nous.`;
  }
}

export default function Speech() {
  const [d, setD] = useState<Data>(DEF);
  const [copied, setCopied] = useState(false);
  useEffect(() => { setD({ ...DEF, ...load<Partial<Data>>("discours", {}) }); }, []);
  const up = (p: Partial<Data>) => { const n = { ...d, ...p }; setD(n); save("discours", n); };
  const text = build(d);
  const copy = async () => { try { await navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch { /* */ } };
  const wa = () => window.open("https://wa.me/?text=" + encodeURIComponent(text), "_blank");
  const f = (k: keyof Data, label: string, ph = "") => <label className="block"><span className="label">{label}</span><input className="field" value={d[k] as string} onChange={(e) => up({ [k]: e.target.value })} placeholder={ph} /></label>;

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="space-y-3">
        <div><p className="label">Type</p><div className="grid grid-cols-2 gap-2">{KINDS.map(([k, l]) => <button key={k} onClick={() => up({ kind: k })} className={`rounded-lg border px-2 py-2 text-sm ${d.kind === k ? "border-brand bg-brand-soft font-semibold text-brand-dark" : "border-line bg-white"}`}>{l}</button>)}</div></div>
        {f("orateur", "Qui parle (facultatif)", "Ex. Le témoin, le président…")}
        {f("occasion", "Occasion / événement", "Ex. le mariage de Mariama et Amadou")}
        {(d.kind === "mariage" || d.kind === "remerciement" || d.kind === "bapteme") && f("sujets", d.kind === "bapteme" ? "Nom de l'enfant" : "Les personnes concernées", d.kind === "bapteme" ? "Ex. petit Ibrahima" : "Ex. Mariama et Amadou")}
        <label className="block"><span className="label">Message personnel (facultatif)</span><textarea className="field h-24" value={d.message} onChange={(e) => up({ message: e.target.value })} placeholder="Une anecdote, un vœu, un mot du cœur…" /></label>
      </div>
      <div className="lg:sticky lg:top-24 lg:self-start">
        <div className="whitespace-pre-wrap rounded-xl border border-line bg-paper p-4 text-[15px] leading-relaxed">{text}</div>
        <div className="mt-3 flex flex-wrap gap-2">
          <button className="btn" onClick={wa}>Partager sur WhatsApp</button>
          <button className="btn-ghost" onClick={copy}>{copied ? "✔ Copié" : "Copier le discours"}</button>
        </div>
        <p className="mt-2 text-xs text-muted">Relisez et personnalisez : un discours sincère vaut mieux qu&apos;un texte parfait.</p>
      </div>
    </div>
  );
}
