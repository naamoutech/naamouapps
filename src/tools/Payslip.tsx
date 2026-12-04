"use client";
import { useEffect, useState } from "react";
import A4Preview from "@/components/A4Preview";
import DocActions from "@/components/DocActions";
import { load, save } from "@/lib/storage";
import { money, num, enLettres } from "@/lib/format";
import { moneyLabel, moneyWords, MONEYS } from "@/lib/africa";

// Bulletin de paie / reçu de salaire simple.
interface Line { id: string; label: string; amount: string }
interface Data { employer: string; employerInfo: string; employee: string; job: string; period: string; base: string; currency: string; primes: Line[]; retenues: Line[]; mode: string }
const uid = () => Math.random().toString(36).slice(2, 9);
const DEF: Data = { employer: "", employerInfo: "", employee: "", job: "", period: "", base: "", currency: "GNF", mode: "Virement", primes: [], retenues: [] };

function Paper({ d }: { d: Data }) {
  const cur = moneyLabel(d.currency);
  const base = num(d.base);
  const primes = d.primes.reduce((a, l) => a + num(l.amount), 0);
  const retenues = d.retenues.reduce((a, l) => a + num(l.amount), 0);
  const brut = base + primes, net = brut - retenues;
  const row = (l: string, v: number, strong = false) => (
    <tr style={{ borderBottom: "1px solid #e7e5e4" }}><td style={{ padding: "2.4mm 3mm", fontWeight: strong ? 700 : 400 }}>{l}</td><td style={{ padding: "2.4mm 3mm", textAlign: "right", fontWeight: strong ? 700 : 400 }}>{money(v)} {cur}</td></tr>
  );
  return (
    <div style={{ padding: "16mm", fontFamily: "Arial, Helvetica, sans-serif", fontSize: "10.5pt", color: "#1c1917", minHeight: "297mm" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", borderBottom: "2px solid #0a4aa3", paddingBottom: "4mm" }}>
        <div><div style={{ fontWeight: 700, fontSize: "13pt" }}>{d.employer || "Employeur"}</div><div style={{ whiteSpace: "pre-wrap", fontSize: "9pt", color: "#57534e" }}>{d.employerInfo}</div></div>
        <div style={{ textAlign: "right" }}><div style={{ fontSize: "18pt", fontWeight: 300 }}>BULLETIN DE PAIE</div><div style={{ fontSize: "10pt" }}>{d.period || "Période"}</div></div>
      </div>
      <div style={{ margin: "6mm 0", display: "flex", justifyContent: "space-between" }}>
        <div><div style={{ fontSize: "9pt", color: "#78716c" }}>Salarié</div><div style={{ fontWeight: 600 }}>{d.employee || "Nom du salarié"}</div><div>{d.job}</div></div>
        <div style={{ textAlign: "right" }}><div style={{ fontSize: "9pt", color: "#78716c" }}>Mode de paiement</div><div>{d.mode}</div></div>
      </div>
      <table style={{ width: "100%", borderCollapse: "collapse", border: "1px solid #e7e5e4" }}>
        <tbody>
          {row("Salaire de base", base)}
          {d.primes.map((l) => l.label || l.amount ? row(l.label || "Prime", num(l.amount)) : null)}
          {primes > 0 && row("Total brut", brut, true)}
          {d.retenues.map((l) => l.label || l.amount ? row(`− ${l.label || "Retenue"}`, num(l.amount)) : null)}
        </tbody>
      </table>
      <div style={{ marginTop: "5mm", background: "#eef4fd", border: "1px solid #0a4aa3", borderRadius: "6px", padding: "4mm" }}>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: "13pt", fontWeight: 800 }}><span>NET À PAYER</span><span>{money(net)} {cur}</span></div>
        <div style={{ fontSize: "9pt", color: "#57534e", marginTop: "1.5mm" }}>Arrêté à la somme de {enLettres(net)}{/(million|milliard)s?$/.test(enLettres(net)) ? " de" : ""} {moneyWords(d.currency === "FCFA" ? "XOF" : d.currency)}.</div>
      </div>
      <div style={{ marginTop: "16mm", display: "flex", justifyContent: "space-between", fontSize: "10pt" }}>
        <div>L&apos;employeur<br /><br />_____________________</div>
        <div style={{ textAlign: "right" }}>Le salarié (pour acquit)<br /><br />_____________________</div>
      </div>
    </div>
  );
}

export default function Payslip() {
  const [d, setD] = useState<Data>(DEF);
  useEffect(() => { setD({ ...DEF, ...load<Partial<Data>>("bulletin-paie", {}) }); }, []);
  const up = (p: Partial<Data>) => { const n = { ...d, ...p }; setD(n); save("bulletin-paie", n); };
  const addLine = (k: "primes" | "retenues") => up({ [k]: [...d[k], { id: uid(), label: "", amount: "" }] } as Partial<Data>);
  const upLine = (k: "primes" | "retenues", id: string, p: Partial<Line>) => up({ [k]: d[k].map((l) => (l.id === id ? { ...l, ...p } : l)) } as Partial<Data>);
  const delLine = (k: "primes" | "retenues", id: string) => up({ [k]: d[k].filter((l) => l.id !== id) } as Partial<Data>);

  const lineEditor = (k: "primes" | "retenues", title: string) => (
    <div>
      <div className="flex items-center justify-between"><span className="label mb-0">{title}</span><button className="text-sm text-brand underline" onClick={() => addLine(k)}>+ Ajouter</button></div>
      {d[k].map((l) => (
        <div key={l.id} className="mt-1 flex gap-2">
          <input className="field" value={l.label} onChange={(e) => upLine(k, l.id, { label: e.target.value })} placeholder={k === "primes" ? "Ex. Transport" : "Ex. Avance"} />
          <input className="field w-28" inputMode="numeric" value={l.amount} onChange={(e) => upLine(k, l.id, { amount: e.target.value })} placeholder="Montant" />
          <button className="text-muted hover:text-red-600" onClick={() => delLine(k, l.id)}>✕</button>
        </div>
      ))}
    </div>
  );

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,340px)_1fr]">
      <div className="space-y-3">
        <label className="block"><span className="label">Employeur</span><input className="field" value={d.employer} onChange={(e) => up({ employer: e.target.value })} placeholder="Nom de l'entreprise" /></label>
        <label className="block"><span className="label">Coordonnées employeur</span><textarea className="field h-16" value={d.employerInfo} onChange={(e) => up({ employerInfo: e.target.value })} placeholder="Adresse, NIF, RCCM…" /></label>
        <div className="grid grid-cols-2 gap-3">
          <label className="block"><span className="label">Salarié</span><input className="field" value={d.employee} onChange={(e) => up({ employee: e.target.value })} /></label>
          <label className="block"><span className="label">Poste</span><input className="field" value={d.job} onChange={(e) => up({ job: e.target.value })} /></label>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <label className="block"><span className="label">Période</span><input className="field" value={d.period} onChange={(e) => up({ period: e.target.value })} placeholder="Décembre 2026" /></label>
          <label className="block"><span className="label">Monnaie</span><select className="field" value={d.currency} onChange={(e) => up({ currency: e.target.value })}>{MONEYS.filter((m) => !["USD", "CNY", "AED"].includes(m.code)).map((m) => <option key={m.code} value={m.code}>{m.flag} {m.code}</option>)}</select></label>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <label className="block"><span className="label">Salaire de base</span><input className="field" inputMode="numeric" value={d.base} onChange={(e) => up({ base: e.target.value })} /></label>
          <label className="block"><span className="label">Mode de paiement</span><input className="field" value={d.mode} onChange={(e) => up({ mode: e.target.value })} /></label>
        </div>
        {lineEditor("primes", "Primes / indemnités")}
        {lineEditor("retenues", "Retenues (avances, cotisations…)")}
      </div>
      <div>
        <A4Preview sign="bulletin-paie"><Paper d={d} /></A4Preview>
        <DocActions name={`bulletin-${(d.employee || "salarie").replace(/\s+/g, "-")}`} />
        <p className="mt-2 text-xs text-muted">Modèle simple. Vérifiez les cotisations et retenues obligatoires selon la législation de votre pays.</p>
      </div>
    </div>
  );
}
