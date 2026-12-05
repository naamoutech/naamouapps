"use client";
import { useEffect, useState } from "react";
import { load, save } from "@/lib/storage";
import { money, num } from "@/lib/format";
import { moneyLabel, MONEYS } from "@/lib/africa";
import PdfButton from "@/components/PdfButton";

// Partage de dépenses de groupe : qui a payé quoi, qui doit à qui.
interface Exp { id: string; label: string; payer: string; amount: number }
interface Store { currency: string; people: string[]; exps: Exp[] }
const uid = () => Math.random().toString(36).slice(2, 9);

export default function SplitExpenses() {
  const [st, setSt] = useState<Store>({ currency: "GNF", people: [], exps: [] });
  const [person, setPerson] = useState("");
  const [f, setF] = useState({ label: "", payer: "", amount: "" });
  useEffect(() => { setSt(load("partage-depenses", { currency: "GNF", people: [], exps: [] })); }, []);
  const persist = (s: Store) => { setSt(s); save("partage-depenses", s); };
  const cur = moneyLabel(st.currency);

  const addPerson = () => { const n = person.trim(); if (!n || st.people.includes(n)) return; persist({ ...st, people: [...st.people, n] }); setPerson(""); };
  const delPerson = (n: string) => persist({ ...st, people: st.people.filter((p) => p !== n), exps: st.exps.filter((e) => e.payer !== n) });
  const addExp = () => { const a = num(f.amount); const payer = f.payer || st.people[0]; if (!a || !payer) return; persist({ ...st, exps: [{ id: uid(), label: f.label.trim() || "Dépense", payer, amount: a }, ...st.exps] }); setF({ label: "", payer, amount: "" }); };
  const delExp = (id: string) => persist({ ...st, exps: st.exps.filter((e) => e.id !== id) });

  const total = st.exps.reduce((a, e) => a + e.amount, 0);
  const share = st.people.length ? total / st.people.length : 0;
  // Solde de chacun : payé − part
  const paid: Record<string, number> = {}; st.people.forEach((p) => (paid[p] = 0));
  st.exps.forEach((e) => (paid[e.payer] = (paid[e.payer] || 0) + e.amount));
  const bal = st.people.map((p) => ({ p, b: (paid[p] || 0) - share }));
  // Règlement : les débiteurs remboursent les créditeurs
  const debt = bal.filter((x) => x.b < -0.5).map((x) => ({ ...x, b: -x.b })).sort((a, b) => b.b - a.b);
  const cred = bal.filter((x) => x.b > 0.5).sort((a, b) => b.b - a.b);
  const settle: { from: string; to: string; amt: number }[] = [];
  let di = 0, ci = 0; const D = debt.map((x) => ({ ...x })), C = cred.map((x) => ({ ...x }));
  while (di < D.length && ci < C.length) { const m = Math.min(D[di].b, C[ci].b); settle.push({ from: D[di].p, to: C[ci].p, amt: m }); D[di].b -= m; C[ci].b -= m; if (D[di].b < 0.5) di++; if (C[ci].b < 0.5) ci++; }

  return (
    <div>
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex-1"><p className="label">Participants</p>
          <div className="flex flex-wrap gap-2">
            {st.people.map((p) => <span key={p} className="flex items-center gap-1 rounded-full bg-brand-soft px-3 py-1 text-sm">{p}<button className="text-muted hover:text-red-600" onClick={() => delPerson(p)}>✕</button></span>)}
          </div>
        </div>
        <select className="field sm:w-36" value={st.currency} onChange={(e) => persist({ ...st, currency: e.target.value })}>{MONEYS.filter((m) => !["USD", "CNY", "AED"].includes(m.code)).map((m) => <option key={m.code} value={m.code}>{m.flag} {m.code}</option>)}</select>
      </div>
      <div className="mt-2 flex gap-2">
        <input className="field" value={person} onChange={(e) => setPerson(e.target.value)} placeholder="Ajouter une personne" onKeyDown={(e) => e.key === "Enter" && addPerson()} />
        <button className="btn whitespace-nowrap" onClick={addPerson}>+ Personne</button>
      </div>

      {st.people.length >= 2 && (
        <div className="mt-5 flex flex-col gap-2 sm:flex-row">
          <input className="field flex-1" value={f.label} onChange={(e) => setF({ ...f, label: e.target.value })} placeholder="Dépense (ex. location salle)" />
          <select className="field sm:w-40" value={f.payer || st.people[0]} onChange={(e) => setF({ ...f, payer: e.target.value })}>{st.people.map((p) => <option key={p}>{p}</option>)}</select>
          <input className="field sm:w-32" inputMode="numeric" value={f.amount} onChange={(e) => setF({ ...f, amount: e.target.value })} placeholder="Montant" onKeyDown={(e) => e.key === "Enter" && addExp()} />
          <button className="btn whitespace-nowrap" onClick={addExp}>+ Ajouter</button>
        </div>
      )}

      <div className="mt-4 space-y-1">
        {st.exps.map((e) => (
          <div key={e.id} className="flex items-center gap-2 border-b border-line py-1.5 text-sm">
            <span className="flex-1">{e.label} <span className="text-muted">— payé par {e.payer}</span></span>
            <span className="font-semibold">{money(e.amount)} {cur}</span>
            <button className="text-muted hover:text-red-600" onClick={() => delExp(e.id)}>✕</button>
          </div>
        ))}
      </div>

      {st.exps.length > 0 && (
        <div className="mt-5 rounded-xl bg-brand-soft p-4">
          <p className="text-sm">Total : <b>{money(total)} {cur}</b> · Part par personne ({st.people.length}) : <b>{money(share)} {cur}</b></p>
          <p className="mt-3 label">Qui doit rembourser qui</p>
          {settle.length === 0 ? <p className="text-sm text-muted">Tout est équilibré.</p> : (
            <ul className="space-y-1 text-sm">
              {settle.map((s, i) => <li key={i}><b>{s.from}</b> doit <b>{money(s.amt)} {cur}</b> à <b>{s.to}</b></li>)}
            </ul>
          )}
          <div className="mt-3"><PdfButton data={() => st.exps.length ? ({
            title: "Partage de dépenses", subtitle: new Date().toLocaleDateString("fr-FR"),
            sections: [
              { heading: "Participants", lines: [st.people.join(", ")] },
              { heading: "Dépenses", rows: st.exps.map((e) => [`${e.label} — payé par ${e.payer}`, `${money(e.amount)} ${cur}`] as [string, string]) },
              { heading: "Bilan", rows: [["Total", `${money(total)} ${cur}`], [`Part par personne (${st.people.length})`, `${money(share)} ${cur}`]] },
              { heading: "Qui rembourse qui", lines: settle.length ? settle.map((s) => `${s.from} doit ${money(s.amt)} ${cur} à ${s.to}`) : ["Tout est équilibré."] },
            ], filename: "partage-depenses",
          }) : null} /></div>
        </div>
      )}
      {st.people.length < 2 && <p className="mt-4 text-sm text-muted">Ajoutez au moins deux participants pour répartir les dépenses.</p>}
    </div>
  );
}
