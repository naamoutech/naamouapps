"use client";
import { useEffect, useState } from "react";
import A4Preview from "@/components/A4Preview";
import DocActions from "@/components/DocActions";
import { load, save } from "@/lib/storage";

// Inspection HSE (hygiène, sécurité, environnement) : modèles de check-list, états, rapport PDF local.
type Etat = "C" | "NC" | "NA";
interface Item { id: string; libelle: string; etat: Etat; crit: "faible" | "moyenne" | "haute"; obs: string }
interface Action { id: string; tache: string; resp: string; echeance: string }
interface Data { modele: string; site: string; date: string; inspecteur: string; zone: string; items: Item[]; actions: Action[]; concl: string }
const uid = () => Math.random().toString(36).slice(2, 9);
const mk = (libs: string[]): Item[] => libs.map((l) => ({ id: uid(), libelle: l, etat: "C", crit: "moyenne", obs: "" }));
const TEMPLATES: Record<string, string[]> = {
  "Sécurité chantier": ["Équipements de protection (EPI) portés", "Zone de travail balisée et signalée", "Échafaudages et échelles conformes", "Extincteur accessible et vérifié", "Câbles et installations électriques protégés", "Trousse de premiers secours disponible", "Engins et outils en bon état", "Accès et sorties dégagés"],
  "EPI (protection individuelle)": ["Casques disponibles et portés", "Chaussures de sécurité", "Gants adaptés au poste", "Lunettes / écran facial", "Gilet haute visibilité", "Protection auditive si bruit", "Harnais pour travail en hauteur"],
  "Hygiène des locaux": ["Propreté des sols et surfaces", "Sanitaires propres et fonctionnels", "Eau potable disponible", "Poubelles vidées régulièrement", "Ventilation / aération suffisante", "Absence de nuisibles", "Zone de repas propre"],
  "Sécurité incendie": ["Extincteurs vérifiés et accessibles", "Issues de secours dégagées", "Alarme incendie fonctionnelle", "Plan d'évacuation affiché", "Consignes de sécurité visibles", "Éclairage de secours opérationnel", "Produits inflammables stockés correctement"],
  "Environnement": ["Déchets triés et évacués", "Absence de déversement / fuite", "Stockage des produits chimiques sécurisé", "Gestion du bruit", "Rejets et émissions maîtrisés", "Bacs de rétention en place"],
};
const MODELES = Object.keys(TEMPLATES);
const DEF: Data = { modele: MODELES[0], site: "", date: "", inspecteur: "", zone: "", items: mk(TEMPLATES[MODELES[0]]), actions: [], concl: "" };
const ETATS: [Etat, string, string][] = [["C", "Conforme", "#047857"], ["NC", "Non conforme", "#b91c1c"], ["NA", "N/A", "#78716c"]];

function score(items: Item[]) { const c = items.filter((i) => i.etat === "C").length; const nc = items.filter((i) => i.etat === "NC").length; const base = c + nc; return { c, nc, pct: base ? Math.round((c / base) * 100) : 0 }; }

function Paper({ d }: { d: Data }) {
  const s = score(d.items);
  const th: React.CSSProperties = { padding: "2mm 3mm", fontSize: "8.5pt", color: "#78716c", textAlign: "left", borderBottom: "1px solid #d6d3d1" };
  const td: React.CSSProperties = { padding: "2mm 3mm", fontSize: "9.5pt", borderBottom: "1px solid #ede9e6", verticalAlign: "top" };
  const col = (e: Etat) => e === "C" ? "#047857" : e === "NC" ? "#b91c1c" : "#78716c";
  return (
    <div style={{ padding: "16mm", fontFamily: "Arial, Helvetica, sans-serif", fontSize: "10pt", color: "#1c1917", minHeight: "297mm" }}>
      <div style={{ borderBottom: "2px solid #0a4aa3", paddingBottom: "3mm", display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
        <div><div style={{ fontSize: "9pt", color: "#0a4aa3", fontWeight: 700 }}>INSPECTION HSE</div><div style={{ fontSize: "15pt", fontWeight: 700 }}>{d.modele}</div><div style={{ fontSize: "9pt", color: "#57534e" }}>{[d.site, d.zone, d.date].filter(Boolean).join(" · ")}{d.inspecteur ? ` — ${d.inspecteur}` : ""}</div></div>
        <div style={{ textAlign: "center", border: "1px solid #0a4aa3", borderRadius: "6px", padding: "2mm 4mm" }}><div style={{ fontSize: "20pt", fontWeight: 800, color: s.pct >= 80 ? "#047857" : s.pct >= 50 ? "#b45309" : "#b91c1c" }}>{s.pct}%</div><div style={{ fontSize: "7.5pt", color: "#78716c" }}>conformité</div></div>
      </div>
      <p style={{ marginTop: "3mm", fontSize: "9pt" }}>{s.c} conforme(s) · <b style={{ color: "#b91c1c" }}>{s.nc} non-conformité(s)</b></p>
      <table style={{ width: "100%", borderCollapse: "collapse", marginTop: "2mm" }}>
        <thead><tr><th style={th}>Point de contrôle</th><th style={{ ...th, textAlign: "center" }}>État</th><th style={{ ...th, textAlign: "center" }}>Criticité</th><th style={th}>Observation</th></tr></thead>
        <tbody>{d.items.map((i) => (
          <tr key={i.id}><td style={td}>{i.libelle}</td><td style={{ ...td, textAlign: "center", fontWeight: 700, color: col(i.etat) }}>{i.etat === "C" ? "Conforme" : i.etat === "NC" ? "Non conf." : "N/A"}</td><td style={{ ...td, textAlign: "center" }}>{i.etat === "NC" ? i.crit : ""}</td><td style={td}>{i.obs}</td></tr>
        ))}</tbody>
      </table>
      {d.actions.some((a) => a.tache) && <div style={{ marginTop: "5mm" }}><b>Actions correctives</b>
        <table style={{ width: "100%", borderCollapse: "collapse", marginTop: "1.5mm" }}>
          <thead><tr><th style={th}>Action</th><th style={th}>Responsable</th><th style={th}>Échéance</th></tr></thead>
          <tbody>{d.actions.filter((a) => a.tache).map((a) => <tr key={a.id}><td style={td}>{a.tache}</td><td style={td}>{a.resp}</td><td style={td}>{a.echeance}</td></tr>)}</tbody>
        </table></div>}
      {d.concl && <div style={{ marginTop: "5mm" }}><b>Conclusion</b><div style={{ whiteSpace: "pre-wrap", marginTop: "1mm" }}>{d.concl}</div></div>}
      <div style={{ marginTop: "14mm", textAlign: "right", fontSize: "10pt" }}>L&apos;inspecteur{d.inspecteur ? ` — ${d.inspecteur}` : ""}<br /><br />_____________________</div>
    </div>
  );
}

export default function HseInspection() {
  const [d, setD] = useState<Data>(DEF);
  useEffect(() => { setD({ ...DEF, ...load<Partial<Data>>("inspection-hse", {}) }); }, []);
  const up = (p: Partial<Data>) => { const n = { ...d, ...p }; setD(n); save("inspection-hse", n); };
  const setModele = (m: string) => up({ modele: m, items: mk(TEMPLATES[m]) });
  const upItem = (id: string, p: Partial<Item>) => up({ items: d.items.map((x) => x.id === id ? { ...x, ...p } : x) });
  const delItem = (id: string) => up({ items: d.items.filter((x) => x.id !== id) });
  const addItem = () => up({ items: [...d.items, { id: uid(), libelle: "", etat: "C", crit: "moyenne", obs: "" }] });
  const addA = () => up({ actions: [...d.actions, { id: uid(), tache: "", resp: "", echeance: "" }] });
  const upA = (id: string, p: Partial<Action>) => up({ actions: d.actions.map((x) => x.id === id ? { ...x, ...p } : x) });
  const delA = (id: string) => up({ actions: d.actions.filter((x) => x.id !== id) });
  const s = score(d.items);
  const f = (k: keyof Data, label: string, ph = "") => <label className="block"><span className="label">{label}</span><input className="field" value={d[k] as string} onChange={(e) => up({ [k]: e.target.value } as Partial<Data>)} placeholder={ph} /></label>;

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,420px)_minmax(0,1fr)]">
      <div className="space-y-3">
        <label className="block"><span className="label">Modèle d&apos;inspection</span><select className="field" value={d.modele} onChange={(e) => setModele(e.target.value)}>{MODELES.map((m) => <option key={m}>{m}</option>)}</select></label>
        <div className="grid grid-cols-2 gap-3">{f("site", "Site / entreprise")}{f("zone", "Zone inspectée")}</div>
        <div className="grid grid-cols-2 gap-3">{f("date", "Date")}{f("inspecteur", "Inspecteur")}</div>
        <div className="rounded-lg bg-brand-soft p-2 text-sm font-semibold text-brand-dark">Conformité : {s.pct}% · {s.nc} non-conformité(s)</div>
        <div>
          <div className="flex items-center justify-between"><span className="label mb-0">Points de contrôle</span><button className="text-sm text-brand underline" onClick={addItem}>+ Point</button></div>
          {d.items.map((i) => (
            <div key={i.id} className="mt-1 space-y-1 rounded-lg border border-line p-2">
              <div className="flex gap-2"><input className="field" value={i.libelle} onChange={(e) => upItem(i.id, { libelle: e.target.value })} placeholder="Point à vérifier" /><button className="text-muted hover:text-red-600" onClick={() => delItem(i.id)}>✕</button></div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex gap-1">{ETATS.map(([e, l, c]) => <button key={e} onClick={() => upItem(i.id, { etat: e })} className="rounded-md border px-2 py-1 text-xs" style={i.etat === e ? { background: c, color: "#fff", borderColor: c } : { borderColor: "#e7e5e4" }}>{l}</button>)}</div>
                {i.etat === "NC" && <select className="field w-28" value={i.crit} onChange={(e) => upItem(i.id, { crit: e.target.value as Item["crit"] })}><option value="faible">Faible</option><option value="moyenne">Moyenne</option><option value="haute">Haute</option></select>}
              </div>
              <input className="field" value={i.obs} onChange={(e) => upItem(i.id, { obs: e.target.value })} placeholder="Observation (facultatif)" />
            </div>
          ))}
        </div>
        <div>
          <div className="flex items-center justify-between"><span className="label mb-0">Actions correctives</span><button className="text-sm text-brand underline" onClick={addA}>+ Action</button></div>
          {d.actions.map((a) => <div key={a.id} className="mt-1 flex gap-2"><input className="field" value={a.tache} onChange={(e) => upA(a.id, { tache: e.target.value })} placeholder="Action" /><input className="field w-28" value={a.resp} onChange={(e) => upA(a.id, { resp: e.target.value })} placeholder="Qui" /><input className="field w-24" value={a.echeance} onChange={(e) => upA(a.id, { echeance: e.target.value })} placeholder="Quand" /><button className="text-muted hover:text-red-600" onClick={() => delA(a.id)}>✕</button></div>)}
        </div>
        <label className="block"><span className="label">Conclusion</span><textarea className="field h-16" value={d.concl} onChange={(e) => up({ concl: e.target.value })} /></label>
      </div>
      <div>
        <A4Preview sign="inspection-hse"><Paper d={d} /></A4Preview>
        <DocActions name={`inspection-hse-${(d.site || "rapport").replace(/\s+/g, "-")}`} />
        <p className="mt-2 text-xs text-muted">Modèles de base, à adapter à votre contexte. Tout reste dans votre appareil.</p>
      </div>
    </div>
  );
}
