"use client";
import { useEffect, useState } from "react";
import A4Preview from "@/components/A4Preview";
import DocActions from "@/components/DocActions";
import { load, save } from "@/lib/storage";

// Planning de publication : quoi poster chaque jour de la semaine, par réseau. Imprimable.
interface Post { id: string; heure: string; reseau: string; sujet: string; fait: boolean }
interface Data { semaine: string; days: Record<string, Post[]> }
const JOURS = ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi", "Dimanche"];
const RESEAUX = ["WhatsApp", "Facebook", "Instagram", "TikTok", "Autre"];
const uid = () => Math.random().toString(36).slice(2, 9);
const DEF: Data = { semaine: "", days: Object.fromEntries(JOURS.map((j) => [j, []])) };
const IDEES = ["Présentez un produit phare", "Témoignage d'un client", "Astuce ou conseil utile", "Coulisses / fabrication", "Promotion de la semaine", "Question à votre communauté", "Rappel horaires / adresse"];

function Paper({ d }: { d: Data }) {
  const th: React.CSSProperties = { padding: "2mm 3mm", fontSize: "8.5pt", color: "#78716c", textAlign: "left", borderBottom: "1px solid #d6d3d1" };
  const td: React.CSSProperties = { padding: "2mm 3mm", fontSize: "9.5pt", borderBottom: "1px solid #ede9e6", verticalAlign: "top" };
  return (
    <div style={{ padding: "16mm", fontFamily: "Arial, Helvetica, sans-serif", fontSize: "10pt", color: "#1c1917", minHeight: "297mm" }}>
      <div style={{ borderBottom: "2px solid #0a4aa3", paddingBottom: "3mm" }}><div style={{ fontSize: "9pt", color: "#0a4aa3", fontWeight: 700 }}>PLANNING DE PUBLICATION</div><div style={{ fontSize: "15pt", fontWeight: 700 }}>{d.semaine || "Semaine"}</div></div>
      <table style={{ width: "100%", borderCollapse: "collapse", marginTop: "3mm" }}>
        <thead><tr><th style={{ ...th, width: "18%" }}>Jour</th><th style={{ ...th, width: "12%" }}>Heure</th><th style={{ ...th, width: "18%" }}>Réseau</th><th style={th}>Contenu à publier</th></tr></thead>
        <tbody>{JOURS.map((j) => { const posts = d.days[j] || []; if (posts.length === 0) return <tr key={j}><td style={{ ...td, fontWeight: 700 }}>{j}</td><td style={td} colSpan={3}>—</td></tr>; return posts.map((p, i) => <tr key={p.id}><td style={{ ...td, fontWeight: 700 }}>{i === 0 ? j : ""}</td><td style={td}>{p.heure}</td><td style={td}>{p.reseau}</td><td style={{ ...td, textDecoration: p.fait ? "line-through" : "none", color: p.fait ? "#78716c" : "#1c1917" }}>{p.sujet}</td></tr>); })}</tbody>
      </table>
    </div>
  );
}

export default function PublishPlanner() {
  const [d, setD] = useState<Data>(DEF);
  useEffect(() => { const s = load<Partial<Data>>("planning-publication", {}); setD({ semaine: s.semaine || "", days: { ...DEF.days, ...(s.days || {}) } }); }, []);
  const up = (p: Partial<Data>) => { const n = { ...d, ...p }; setD(n); save("planning-publication", n); };
  const add = (j: string) => up({ days: { ...d.days, [j]: [...(d.days[j] || []), { id: uid(), heure: "", reseau: RESEAUX[0], sujet: "", fait: false }] } });
  const upd = (j: string, id: string, p: Partial<Post>) => up({ days: { ...d.days, [j]: d.days[j].map((x) => x.id === id ? { ...x, ...p } : x) } });
  const del = (j: string, id: string) => up({ days: { ...d.days, [j]: d.days[j].filter((x) => x.id !== id) } });

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,460px)_minmax(0,1fr)]">
      <div className="space-y-3">
        <label className="block"><span className="label">Semaine</span><input className="field" value={d.semaine} onChange={(e) => up({ semaine: e.target.value })} placeholder="Ex. Semaine du 8 au 14 décembre" /></label>
        <div className="rounded-lg bg-brand-soft p-2 text-xs text-ink/80"><b>Idées :</b> {IDEES.join(" · ")}</div>
        {JOURS.map((j) => (
          <div key={j} className="rounded-lg border border-line p-2">
            <div className="flex items-center justify-between"><span className="font-semibold">{j}</span><button className="text-sm text-brand underline" onClick={() => add(j)}>+ Publication</button></div>
            {(d.days[j] || []).map((p) => (
              <div key={p.id} className="mt-1 flex flex-wrap items-center gap-2">
                <input className="field w-20" value={p.heure} onChange={(e) => upd(j, p.id, { heure: e.target.value })} placeholder="Heure" />
                <select className="field w-32" value={p.reseau} onChange={(e) => upd(j, p.id, { reseau: e.target.value })}>{RESEAUX.map((r) => <option key={r}>{r}</option>)}</select>
                <input className="field min-w-[120px] flex-1" value={p.sujet} onChange={(e) => upd(j, p.id, { sujet: e.target.value })} placeholder="Quoi publier" />
                <label className="flex items-center gap-1 text-xs"><input type="checkbox" checked={p.fait} onChange={(e) => upd(j, p.id, { fait: e.target.checked })} />fait</label>
                <button className="text-muted hover:text-red-600" onClick={() => del(j, p.id)}>✕</button>
              </div>
            ))}
          </div>
        ))}
      </div>
      <div>
        <A4Preview sign="planning-publication"><Paper d={d} /></A4Preview>
        <DocActions name={`planning-${(d.semaine || "semaine").replace(/\s+/g, "-")}`} />
        <p className="mt-2 text-xs text-muted">Astuce : associez chaque publication à un visuel créé dans le Créateur de visuels.</p>
      </div>
    </div>
  );
}
