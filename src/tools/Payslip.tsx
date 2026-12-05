"use client";
import { useEffect, useState } from "react";
import A4Preview from "@/components/A4Preview";
import DocActions from "@/components/DocActions";
import { load, save } from "@/lib/storage";
import { money, num, enLettres } from "@/lib/format";
import { moneyLabel, moneyWords, MONEYS } from "@/lib/africa";

// Bulletin de paie : deux modèles au choix (détaillé privé, administratif agent).
type Tpl = "detaille" | "administratif";
interface Line { id: string; code: string; label: string; base: string; gain: string; retenue: string }
interface Data {
  template: Tpl;
  employer: string; employerInfo: string;
  employee: string; job: string; period: string; currency: string; mode: string; base: string;
  // Champs du modèle administratif
  matricule: string; corps: string; indice: string; echelon: string; position: string; service: string; affectation: string; pension: string; retraite: string;
  lines: Line[];
}
const uid = () => Math.random().toString(36).slice(2, 9);
const DEF: Data = { template: "detaille", employer: "", employerInfo: "", employee: "", job: "", period: "", currency: "GNF", mode: "Virement", base: "",
  matricule: "", corps: "", indice: "", echelon: "", position: "", service: "", affectation: "", pension: "", retraite: "", lines: [] };

const sum = (ls: Line[], k: "gain" | "retenue") => ls.reduce((a, l) => a + num(l[k]), 0);
const totals = (d: Data) => { const g = sum(d.lines, "gain"), r = sum(d.lines, "retenue"); const brut = num(d.base) + g; return { brut, retenues: r, net: brut - r }; };
const words = (d: Data, net: number) => `Arrêté à la somme de ${enLettres(net)}${/(million|milliard)s?$/.test(enLettres(net)) ? " de" : ""} ${moneyWords(d.currency === "FCFA" ? "XOF" : d.currency)}.`;

function Detaille({ d }: { d: Data }) {
  const cur = moneyLabel(d.currency); const { brut, retenues, net } = totals(d);
  const th: React.CSSProperties = { padding: "2.2mm 3mm", fontSize: "8.5pt", color: "#78716c", textAlign: "right", borderBottom: "1px solid #d6d3d1" };
  const td: React.CSSProperties = { padding: "2.2mm 3mm", textAlign: "right", borderBottom: "1px solid #ede9e6" };
  return (
    <div style={{ padding: "16mm", fontFamily: "Arial, Helvetica, sans-serif", fontSize: "10pt", color: "#1c1917", minHeight: "297mm" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", borderBottom: "2px solid #0a4aa3", paddingBottom: "4mm" }}>
        <div><div style={{ fontWeight: 700, fontSize: "13pt" }}>{d.employer || "Employeur"}</div><div style={{ whiteSpace: "pre-wrap", fontSize: "8.5pt", color: "#57534e" }}>{d.employerInfo}</div></div>
        <div style={{ textAlign: "right" }}><div style={{ fontSize: "17pt", fontWeight: 300 }}>BULLETIN DE PAIE</div><div style={{ fontSize: "10pt" }}>{d.period || "Période"}</div></div>
      </div>
      <div style={{ margin: "5mm 0", display: "flex", justifyContent: "space-between" }}>
        <div><div style={{ fontSize: "8.5pt", color: "#78716c" }}>Salarié</div><div style={{ fontWeight: 600 }}>{d.employee || "Nom du salarié"}</div><div>{d.job}</div></div>
        <div style={{ textAlign: "right" }}><div style={{ fontSize: "8.5pt", color: "#78716c" }}>Mode de paiement</div><div>{d.mode}</div></div>
      </div>
      <table style={{ width: "100%", borderCollapse: "collapse" }}>
        <thead><tr><th style={{ ...th, textAlign: "left" }}>Rubrique</th><th style={th}>Base</th><th style={th}>À payer</th><th style={th}>À déduire</th></tr></thead>
        <tbody>
          <tr><td style={{ ...td, textAlign: "left" }}>Salaire de base</td><td style={td}>{d.base ? money(num(d.base)) : ""}</td><td style={td}>{money(num(d.base))}</td><td style={td}></td></tr>
          {d.lines.map((l) => (l.label || l.gain || l.retenue) ? (
            <tr key={l.id}><td style={{ ...td, textAlign: "left" }}>{l.label || "—"}</td><td style={td}>{l.base ? money(num(l.base)) : ""}</td><td style={td}>{l.gain ? money(num(l.gain)) : ""}</td><td style={td}>{l.retenue ? money(num(l.retenue)) : ""}</td></tr>
          ) : null)}
          <tr><td style={{ ...td, textAlign: "left", fontWeight: 700 }}>Total brut</td><td style={td}></td><td style={{ ...td, fontWeight: 700 }}>{money(brut)} {cur}</td><td style={td}></td></tr>
          <tr><td style={{ ...td, textAlign: "left", fontWeight: 700 }}>Total des retenues</td><td style={td}></td><td style={td}></td><td style={{ ...td, fontWeight: 700 }}>{money(retenues)} {cur}</td></tr>
        </tbody>
      </table>
      <div style={{ marginTop: "5mm", background: "#eef4fd", border: "1px solid #0a4aa3", borderRadius: "6px", padding: "4mm" }}>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: "13pt", fontWeight: 800 }}><span>NET À PAYER</span><span>{money(net)} {cur}</span></div>
        <div style={{ fontSize: "8.5pt", color: "#57534e", marginTop: "1.5mm" }}>{words(d, net)}</div>
      </div>
      <p style={{ fontSize: "8pt", color: "#78716c", marginTop: "4mm" }}>Document de calcul — paramètres fiscaux et sociaux (CNSS, RTS…) à faire valider selon la législation en vigueur.</p>
      <div style={{ marginTop: "14mm", display: "flex", justifyContent: "space-between", fontSize: "10pt" }}>
        <div>L&apos;employeur<br /><br />_____________________</div>
        <div style={{ textAlign: "right" }}>Le salarié (pour acquit)<br /><br />_____________________</div>
      </div>
    </div>
  );
}

function Administratif({ d }: { d: Data }) {
  const cur = moneyLabel(d.currency); const { net } = totals(d);
  const info: [string, string][] = [["Matricule", d.matricule], ["Corps / Grade", d.corps], ["Indice", d.indice], ["Échelon", d.echelon], ["Position statutaire", d.position], ["Service", d.service], ["Lieu d'affectation", d.affectation]];
  const th: React.CSSProperties = { padding: "2mm 3mm", fontSize: "8pt", color: "#fff", background: "#13385f", textAlign: "right" };
  const td: React.CSSProperties = { padding: "2mm 3mm", textAlign: "right", borderBottom: "1px solid #e7e5e4", fontSize: "9pt" };
  return (
    <div style={{ padding: "14mm", fontFamily: "Arial, Helvetica, sans-serif", fontSize: "9.5pt", color: "#1c1917", minHeight: "297mm" }}>
      <div style={{ textAlign: "center", borderBottom: "2px solid #13385f", paddingBottom: "3mm" }}>
        <div style={{ fontWeight: 700, fontSize: "12pt" }}>{d.employer || "Nom de la structure"}</div>
        <div style={{ fontSize: "8pt", color: "#57534e", whiteSpace: "pre-wrap" }}>{d.employerInfo}</div>
        <div style={{ fontSize: "14pt", fontWeight: 700, marginTop: "2mm", letterSpacing: "0.03em" }}>BULLETIN DE SALAIRE</div>
        <div style={{ fontSize: "9pt" }}>Période : {d.period || "—"}</div>
      </div>
      <div style={{ border: "1px solid #d6d3d1", margin: "4mm 0", padding: "3mm", display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1.5mm 6mm" }}>
        <div style={{ gridColumn: "1 / -1", fontWeight: 700, fontSize: "9pt", color: "#13385f" }}>Agent : {d.employee || "Nom de l'agent"} {d.job ? `— ${d.job}` : ""}</div>
        {info.filter(([, v]) => v).map(([k, v]) => <div key={k} style={{ fontSize: "8.5pt" }}><span style={{ color: "#78716c" }}>{k} : </span><b>{v}</b></div>)}
      </div>
      <table style={{ width: "100%", borderCollapse: "collapse", border: "1px solid #d6d3d1" }}>
        <thead><tr><th style={{ ...th, textAlign: "left" }}>Code</th><th style={{ ...th, textAlign: "left" }}>Libellé</th><th style={th}>Base</th><th style={th}>Gain</th><th style={th}>Retenue</th></tr></thead>
        <tbody>
          <tr><td style={{ ...td, textAlign: "left" }}>0001</td><td style={{ ...td, textAlign: "left" }}>Salaire de base</td><td style={td}>{d.base ? money(num(d.base)) : ""}</td><td style={td}>{money(num(d.base))}</td><td style={td}></td></tr>
          {d.lines.map((l) => (l.label || l.gain || l.retenue) ? (
            <tr key={l.id}><td style={{ ...td, textAlign: "left" }}>{l.code}</td><td style={{ ...td, textAlign: "left" }}>{l.label || "—"}</td><td style={td}>{l.base ? money(num(l.base)) : ""}</td><td style={td}>{l.gain ? money(num(l.gain)) : ""}</td><td style={td}>{l.retenue ? money(num(l.retenue)) : ""}</td></tr>
          ) : null)}
        </tbody>
      </table>
      <div style={{ marginTop: "4mm", display: "flex", justifyContent: "flex-end" }}>
        <div style={{ background: "#13385f", color: "#fff", borderRadius: "5px", padding: "3mm 6mm", fontSize: "12pt", fontWeight: 800 }}>NET À PAYER : {money(net)} {cur}</div>
      </div>
      <div style={{ fontSize: "8.5pt", color: "#57534e", marginTop: "2mm", textAlign: "right" }}>{words(d, net)}</div>
      {(d.pension || d.retraite) && (
        <div style={{ marginTop: "5mm", border: "1px solid #d6d3d1", padding: "3mm", fontSize: "8.5pt", display: "flex", justifyContent: "space-between" }}>
          {d.retraite && <div><span style={{ color: "#78716c" }}>Date probable de départ à la retraite : </span><b>{d.retraite}</b></div>}
          {d.pension && <div><span style={{ color: "#78716c" }}>Pension prévisionnelle : </span><b>{money(num(d.pension))} {cur}</b></div>}
        </div>
      )}
      <p style={{ fontSize: "7.5pt", color: "#a8a29e", marginTop: "5mm", textAlign: "center" }}>Document établi par la structure employeuse. Paramètres à valider selon la réglementation applicable.</p>
    </div>
  );
}

export default function Payslip() {
  const [d, setD] = useState<Data>(DEF);
  useEffect(() => { setD({ ...DEF, ...load<Partial<Data>>("bulletin-paie", {}) }); }, []);
  const up = (p: Partial<Data>) => { const n = { ...d, ...p }; setD(n); save("bulletin-paie", n); };
  const addLine = () => up({ lines: [...d.lines, { id: uid(), code: "", label: "", base: "", gain: "", retenue: "" }] });
  const upLine = (id: string, p: Partial<Line>) => up({ lines: d.lines.map((l) => (l.id === id ? { ...l, ...p } : l)) });
  const delLine = (id: string) => up({ lines: d.lines.filter((l) => l.id !== id) });
  const admin = d.template === "administratif";

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,360px)_minmax(0,1fr)]">
      <div className="space-y-3">
        <div><p className="label">Modèle</p>
          <div className="grid grid-cols-2 gap-2">
            {([["detaille", "Détaillé (privé)"], ["administratif", "Administratif (agent)"]] as const).map(([k, l]) => (
              <button key={k} onClick={() => up({ template: k })} className={`rounded-lg border px-3 py-2 text-sm ${d.template === k ? "border-brand bg-brand-soft font-semibold text-brand-dark" : "border-line bg-white"}`}>{l}</button>
            ))}
          </div>
        </div>
        <label className="block"><span className="label">{admin ? "Structure employeuse" : "Employeur"}</span><input className="field" value={d.employer} onChange={(e) => up({ employer: e.target.value })} placeholder="Nom de l'entreprise / structure" /></label>
        <label className="block"><span className="label">Coordonnées (en-tête)</span><textarea className="field h-16" value={d.employerInfo} onChange={(e) => up({ employerInfo: e.target.value })} placeholder="Adresse, NIF, RCCM / identifiant…" /></label>
        <div className="grid grid-cols-2 gap-3">
          <label className="block"><span className="label">{admin ? "Agent" : "Salarié"}</span><input className="field" value={d.employee} onChange={(e) => up({ employee: e.target.value })} /></label>
          <label className="block"><span className="label">{admin ? "Fonction" : "Poste"}</span><input className="field" value={d.job} onChange={(e) => up({ job: e.target.value })} /></label>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <label className="block"><span className="label">Période</span><input className="field" value={d.period} onChange={(e) => up({ period: e.target.value })} placeholder="Décembre 2026" /></label>
          <label className="block"><span className="label">Monnaie</span><select className="field" value={d.currency} onChange={(e) => up({ currency: e.target.value })}>{MONEYS.filter((m) => !["USD", "CNY", "AED"].includes(m.code)).map((m) => <option key={m.code} value={m.code}>{m.flag} {m.code}</option>)}</select></label>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <label className="block"><span className="label">Salaire de base</span><input className="field" inputMode="numeric" value={d.base} onChange={(e) => up({ base: e.target.value })} /></label>
          <label className="block"><span className="label">Mode de paiement</span><input className="field" value={d.mode} onChange={(e) => up({ mode: e.target.value })} /></label>
        </div>

        {admin && (
          <div className="rounded-lg border border-line bg-paper p-3">
            <p className="label">Informations statutaires</p>
            <div className="grid grid-cols-2 gap-2">
              {([["matricule", "Matricule"], ["corps", "Corps / Grade"], ["indice", "Indice"], ["echelon", "Échelon"], ["position", "Position"], ["service", "Service"], ["affectation", "Affectation"], ["retraite", "Départ retraite"]] as const).map(([k, l]) => (
                <label key={k} className="block"><span className="label text-xs">{l}</span><input className="field" value={d[k]} onChange={(e) => up({ [k]: e.target.value } as Partial<Data>)} /></label>
              ))}
              <label className="block"><span className="label text-xs">Pension prévisionnelle</span><input className="field" inputMode="numeric" value={d.pension} onChange={(e) => up({ pension: e.target.value })} /></label>
            </div>
          </div>
        )}

        <div>
          <div className="flex items-center justify-between"><span className="label mb-0">Rubriques (primes, indemnités, cotisations…)</span><button className="text-sm text-brand underline" onClick={addLine}>+ Ajouter</button></div>
          {d.lines.map((l) => (
            <div key={l.id} className="mt-1 space-y-1 rounded-lg border border-line p-2">
              <div className="flex gap-2">
                {admin && <input className="field w-16" value={l.code} onChange={(e) => upLine(l.id, { code: e.target.value })} placeholder="Code" />}
                <input className="field" value={l.label} onChange={(e) => upLine(l.id, { label: e.target.value })} placeholder="Libellé (ex. Transport, CNSS, RTS)" />
                <button className="text-muted hover:text-red-600" onClick={() => delLine(l.id)}>✕</button>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <input className="field" inputMode="numeric" value={l.base} onChange={(e) => upLine(l.id, { base: e.target.value })} placeholder="Base" />
                <input className="field" inputMode="numeric" value={l.gain} onChange={(e) => upLine(l.id, { gain: e.target.value })} placeholder="À payer" />
                <input className="field" inputMode="numeric" value={l.retenue} onChange={(e) => upLine(l.id, { retenue: e.target.value })} placeholder="À déduire" />
              </div>
            </div>
          ))}
          <p className="mt-1 text-xs text-muted">« À payer » = prime/indemnité (gain). « À déduire » = retenue (CNSS, RTS, avance…).</p>
        </div>
      </div>
      <div>
        <A4Preview sign="bulletin-paie">{admin ? <Administratif d={d} /> : <Detaille d={d} />}</A4Preview>
        <DocActions name={`bulletin-${(d.employee || "salarie").replace(/\s+/g, "-")}`} />
        <p className="mt-2 text-xs text-muted">Deux modèles au choix. Vérifiez les cotisations et retenues obligatoires selon la législation de votre pays.</p>
      </div>
    </div>
  );
}
