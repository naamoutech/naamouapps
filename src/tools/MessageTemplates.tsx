"use client";
import { useEffect, useState } from "react";
import { load, save } from "@/lib/storage";

// Modèles de messages réseaux sociaux (publicité, communication) à copier/partager.
type Cat = "promo" | "produit" | "ouverture" | "recrutement" | "evenement" | "remerciement";
interface Data { cat: Cat; entreprise: string; sujet: string; prix: string; date: string; lieu: string; contact: string; details: string }
const DEF: Data = { cat: "promo", entreprise: "", sujet: "", prix: "", date: "", lieu: "", contact: "", details: "" };

const CATS: [Cat, string][] = [["promo", "Promotion"], ["produit", "Nouveau produit"], ["ouverture", "Ouverture"], ["recrutement", "Recrutement"], ["evenement", "Événement"], ["remerciement", "Remerciement"]];
const HASH: Record<Cat, string> = {
  promo: "#promo #bonplan #Conakry #Guinée", produit: "#nouveauté #Conakry #Guinée #shopping",
  ouverture: "#ouverture #Conakry #Guinée", recrutement: "#recrutement #emploi #Guinée #Conakry",
  evenement: "#événement #Conakry #Guinée", remerciement: "#merci #Guinée",
};
function build(d: Data): string {
  const E = d.entreprise || "Notre entreprise", S = d.sujet || "…", C = d.contact ? `\n📞 ${d.contact}` : "", L = d.lieu ? `\n📍 ${d.lieu}` : "", D = d.date ? `\n🗓️ ${d.date}` : "";
  const extra = d.details ? `\n${d.details}` : "";
  switch (d.cat) {
    case "promo": return `🔥 PROMO chez ${E} !\n${S}${d.prix ? ` — maintenant à ${d.prix}` : ""}.${extra}\nProfitez-en vite, quantités limitées.${D}${L}${C}`;
    case "produit": return `✨ Nouveauté chez ${E} !\nDécouvrez : ${S}.${d.prix ? `\nPrix : ${d.prix}` : ""}${extra}\nDisponible dès maintenant.${L}${C}`;
    case "ouverture": return `🎉 ${E} ouvre ses portes !\n${S}${extra}\nVenez nombreux.${D}${L}${C}`;
    case "recrutement": return `📢 ${E} recrute !\nNous recherchons : ${S}.${extra}\nEnvoyez votre candidature.${D}${C}`;
    case "evenement": return `📣 ${E} vous invite !\n${S}${extra}\nNe manquez pas ce rendez-vous.${D}${L}${C}`;
    case "remerciement": return `🙏 Merci de la part de ${E} !\n${S || "Merci à tous nos clients pour votre confiance."}${extra}\nÀ très bientôt.${C}`;
  }
}

export default function MessageTemplates() {
  const [d, setD] = useState<Data>(DEF);
  const [copied, setCopied] = useState(false);
  useEffect(() => { setD({ ...DEF, ...load<Partial<Data>>("studio-messages", {}) }); }, []);
  const up = (p: Partial<Data>) => { const n = { ...d, ...p }; setD(n); save("studio-messages", n); };
  const text = build(d) + "\n\n" + HASH[d.cat];
  const copy = async () => { try { await navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch { /* ignore */ } };
  const wa = () => window.open("https://wa.me/?text=" + encodeURIComponent(text), "_blank");
  const f = (k: keyof Data, label: string, ph = "") => <label className="block"><span className="label">{label}</span><input className="field" value={d[k] as string} onChange={(e) => up({ [k]: e.target.value })} placeholder={ph} /></label>;

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="space-y-3">
        <div><p className="label">Type de message</p><div className="grid grid-cols-2 gap-2 sm:grid-cols-3">{CATS.map(([k, l]) => <button key={k} onClick={() => up({ cat: k })} className={`rounded-lg border px-2 py-2 text-sm ${d.cat === k ? "border-brand bg-brand-soft font-semibold text-brand-dark" : "border-line bg-white"}`}>{l}</button>)}</div></div>
        {f("entreprise", "Votre entreprise")}
        {f("sujet", d.cat === "recrutement" ? "Poste(s) recherché(s)" : d.cat === "remerciement" ? "Message" : "Sujet / produit", d.cat === "recrutement" ? "Infographe, Community Manager…" : "Ex. Sac en cuir")}
        {d.cat !== "recrutement" && d.cat !== "remerciement" && f("prix", "Prix (facultatif)", "Ex. 150 000 GNF")}
        <div className="grid grid-cols-2 gap-3">{f("date", "Date (facultatif)")}{f("lieu", "Lieu (facultatif)")}</div>
        {f("contact", "Contact (téléphone / WhatsApp)")}
        <label className="block"><span className="label">Détails en plus (facultatif)</span><textarea className="field h-16" value={d.details} onChange={(e) => up({ details: e.target.value })} /></label>
      </div>
      <div className="lg:sticky lg:top-24 lg:self-start">
        <div className="whitespace-pre-wrap rounded-xl border border-line bg-paper p-4 text-sm">{text}</div>
        <div className="mt-3 flex flex-wrap gap-2">
          <button className="btn" onClick={wa}>Partager sur WhatsApp</button>
          <button className="btn-ghost" onClick={copy}>{copied ? "✔ Copié" : "Copier le texte"}</button>
        </div>
        <p className="mt-2 text-xs text-muted">Astuce : associez ce message à un visuel créé dans le Créateur de visuels.</p>
      </div>
    </div>
  );
}
