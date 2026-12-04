"use client";
import { useEffect, useState } from "react";
import { load, save } from "@/lib/storage";
import { money, num } from "@/lib/format";
import { MONEYS, moneyLabel } from "@/lib/africa";

// Caisse du jour : recettes et dépenses d'une journée, solde et bénéfice.
interface Mvt { id: string; date: string; label: string; amount: number; type: "in" | "out" }
interface Store { currency: string; mvts: Mvt[] }
const uid = () => Math.random().toString(36).slice(2, 9);
const todayIso = () => new Date().toISOString().slice(0, 10);
const frDate = (s: string) => { const [y, m, d] = s.split("-"); return `${d}/${m}/${y}`; };

export default function Caisse() {
  const [st, setSt] = useState<Store>({ currency: "GNF", mvts: [] });
  const [day, setDay] = useState(todayIso());
  const [form, setForm] = useState({ label: "", amount: "", type: "in" as "in" | "out" });
  useEffect(() => { setSt(load("caisse", { currency: "GNF", mvts: [] })); }, []);
  const persist = (s: Store) => { setSt(s); save("caisse", s); };
  const cur = moneyLabel(st.currency);

  const add = () => { const a = num(form.amount); if (!a) return; const m: Mvt = { id: uid(), date: day, label: form.label.trim() || (form.type === "in" ? "Recette" : "Dépense"), amount: a, type: form.type }; persist({ ...st, mvts: [m, ...st.mvts] }); setForm({ label: "", amount: "", type: form.type }); };
  const del = (id: string) => persist({ ...st, mvts: st.mvts.filter((m) => m.id !== id) });

  const dayMvts = st.mvts.filter((m) => m.date === day);
  const recettes = dayMvts.filter((m) => m.type === "in").reduce((a, m) => a + m.amount, 0);
  const depenses = dayMvts.filter((m) => m.type === "out").reduce((a, m) => a + m.amount, 0);
  const solde = recettes - depenses;
  const days = [...new Set(st.mvts.map((m) => m.date))].sort().reverse();

  return (
    <div>
      <div className="flex flex-wrap items-center gap-3">
        <label className="text-sm">Jour <input type="date" className="field mt-1 py-1.5" value={day} onChange={(e) => setDay(e.target.value)} /></label>
        <label className="ml-auto text-sm">Monnaie
          <select className="field mt-1 py-1.5" value={st.currency} onChange={(e) => persist({ ...st, currency: e.target.value })}>{MONEYS.filter((m) => !["USD", "CNY", "AED"].includes(m.code)).map((m) => <option key={m.code} value={m.code}>{m.flag} {m.name}</option>)}</select>
        </label>
      </div>

      <div className="mt-4 grid grid-cols-3 gap-3 text-center">
        <div className="rounded-xl bg-green-50 p-3"><p className="text-xs text-muted">Recettes</p><p className="font-bold text-green-700">{money(recettes)} {cur}</p></div>
        <div className="rounded-xl bg-red-50 p-3"><p className="text-xs text-muted">Dépenses</p><p className="font-bold text-red-600">{money(depenses)} {cur}</p></div>
        <div className="rounded-xl bg-brand-soft p-3"><p className="text-xs text-muted">Solde / bénéfice</p><p className={`font-bold ${solde < 0 ? "text-red-600" : "text-brand-dark"}`}>{money(solde)} {cur}</p></div>
      </div>

      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
        <div className="flex gap-1 rounded-lg bg-paper p-1">
          {(["in", "out"] as const).map((t) => <button key={t} onClick={() => setForm({ ...form, type: t })} className={`rounded-md px-3 py-1.5 text-sm font-medium ${form.type === t ? "bg-white text-brand shadow-sm" : "text-muted"}`}>{t === "in" ? "Recette" : "Dépense"}</button>)}
        </div>
        <input className="field flex-1" value={form.label} onChange={(e) => setForm({ ...form, label: e.target.value })} placeholder="Libellé (ex. vente, transport, achat marchandise)" />
        <input className="field sm:w-32" inputMode="numeric" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} placeholder="Montant" onKeyDown={(e) => e.key === "Enter" && add()} />
        <button className="btn whitespace-nowrap" onClick={add}>+ Ajouter</button>
      </div>

      <div className="mt-4 space-y-1">
        {dayMvts.map((m) => (
          <div key={m.id} className="flex items-center gap-2 border-b border-line py-1.5 text-sm">
            <span className={`h-2 w-2 rounded-full ${m.type === "in" ? "bg-green-500" : "bg-red-500"}`} />
            <span className="flex-1">{m.label}</span>
            <span className={m.type === "in" ? "text-green-700" : "text-red-600"}>{m.type === "in" ? "+" : "−"}{money(m.amount)} {cur}</span>
            <button className="text-muted hover:text-red-600" onClick={() => del(m.id)}>✕</button>
          </div>
        ))}
        {dayMvts.length === 0 && <p className="text-sm text-muted">Aucun mouvement ce jour. Ajoutez une recette ou une dépense.</p>}
      </div>

      {days.length > 1 && (
        <div className="mt-6">
          <p className="label">Autres jours</p>
          <div className="flex flex-wrap gap-2">{days.filter((d) => d !== day).slice(0, 10).map((d) => { const s = st.mvts.filter((m) => m.date === d).reduce((a, m) => a + (m.type === "in" ? m.amount : -m.amount), 0); return <button key={d} className="rounded-full border border-line px-3 py-1 text-sm hover:bg-paper" onClick={() => setDay(d)}>{frDate(d)} · {money(s)} {cur}</button>; })}</div>
        </div>
      )}
    </div>
  );
}
