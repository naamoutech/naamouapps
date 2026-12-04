"use client";
import { useEffect, useState } from "react";
import { load, save } from "@/lib/storage";
import { money, num } from "@/lib/format";
import { MONEYS, moneyLabel } from "@/lib/africa";

// Suivi des factures impayées : échéances, relances, total à recouvrer.
interface Inv { id: string; client: string; phone: string; number: string; amount: number; due: string; paid: boolean }
interface Store { currency: string; items: Inv[] }
const uid = () => Math.random().toString(36).slice(2, 9);
const todayIso = () => new Date().toISOString().slice(0, 10);
const frDate = (s: string) => { if (!s) return "—"; const [y, m, d] = s.split("-"); return `${d}/${m}/${y}`; };

export default function UnpaidInvoices() {
  const [st, setSt] = useState<Store>({ currency: "XOF", items: [] });
  const [f, setF] = useState({ client: "", phone: "", number: "", amount: "", due: "" });
  useEffect(() => { setSt(load("factures-impayees", { currency: "XOF", items: [] })); }, []);
  const persist = (s: Store) => { setSt(s); save("factures-impayees", s); };
  const cur = moneyLabel(st.currency);

  const add = () => { const a = num(f.amount); if (!a || !f.client.trim()) return; const i: Inv = { id: uid(), client: f.client.trim(), phone: f.phone.trim(), number: f.number.trim(), amount: a, due: f.due, paid: false }; persist({ ...st, items: [i, ...st.items] }); setF({ client: "", phone: "", number: "", amount: "", due: "" }); };
  const toggle = (id: string) => persist({ ...st, items: st.items.map((i) => (i.id === id ? { ...i, paid: !i.paid } : i)) });
  const del = (id: string) => persist({ ...st, items: st.items.filter((i) => i.id !== id) });
  const relance = (i: Inv) => { const msg = `Bonjour ${i.client}, la facture ${i.number || ""} d'un montant de ${money(i.amount)} ${cur}${i.due ? `, échue le ${frDate(i.due)}` : ""} reste à régler. Merci.`; window.open(`https://wa.me/${i.phone.replace(/\D/g, "")}?text=${encodeURIComponent(msg)}`, "_blank"); };

  const today = todayIso();
  const unpaid = st.items.filter((i) => !i.paid);
  const totalDu = unpaid.reduce((a, i) => a + i.amount, 0);
  const enRetard = unpaid.filter((i) => i.due && i.due < today);
  const totalRetard = enRetard.reduce((a, i) => a + i.amount, 0);

  return (
    <div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <div className="rounded-xl bg-brand-soft p-3 text-center"><p className="text-xs text-muted">À recouvrer</p><p className="font-bold text-brand-dark">{money(totalDu)} {cur}</p></div>
        <div className="rounded-xl bg-red-50 p-3 text-center"><p className="text-xs text-muted">En retard</p><p className="font-bold text-red-600">{money(totalRetard)} {cur}</p></div>
        <div className="col-span-2 rounded-xl bg-paper p-3 text-center sm:col-span-1"><p className="text-xs text-muted">Factures ouvertes</p><p className="font-bold">{unpaid.length}</p></div>
      </div>

      <div className="mt-4 grid gap-2 sm:grid-cols-2">
        <input className="field" value={f.client} onChange={(e) => setF({ ...f, client: e.target.value })} placeholder="Client" />
        <input className="field" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} placeholder="Téléphone (ex. 225 07…)" />
        <input className="field" value={f.number} onChange={(e) => setF({ ...f, number: e.target.value })} placeholder="N° de facture (ex. F-001)" />
        <input className="field" inputMode="numeric" value={f.amount} onChange={(e) => setF({ ...f, amount: e.target.value })} placeholder="Montant" />
        <label className="text-sm text-muted">Échéance <input type="date" className="field mt-1" value={f.due} onChange={(e) => setF({ ...f, due: e.target.value })} /></label>
        <div className="flex items-end gap-2">
          <select className="field py-2" value={st.currency} onChange={(e) => persist({ ...st, currency: e.target.value })}>{MONEYS.filter((m) => !["USD", "CNY", "AED"].includes(m.code)).map((m) => <option key={m.code} value={m.code}>{m.flag} {m.code}</option>)}</select>
          <button className="btn flex-1 whitespace-nowrap" onClick={add}>+ Ajouter</button>
        </div>
      </div>

      <div className="mt-5 space-y-2">
        {st.items.map((i) => { const late = !i.paid && i.due && i.due < today; return (
          <div key={i.id} className={`flex flex-wrap items-center gap-2 rounded-xl border p-3 ${i.paid ? "border-line opacity-60" : late ? "border-red-300 bg-red-50" : "border-line"}`}>
            <input type="checkbox" className="h-5 w-5 accent-[#0a4aa3]" checked={i.paid} onChange={() => toggle(i.id)} title="Marquer payée" />
            <div className="flex-1">
              <p className={`font-semibold ${i.paid ? "line-through" : ""}`}>{i.client} {i.number && <span className="text-xs font-normal text-muted">· {i.number}</span>}</p>
              <p className="text-xs text-muted">Échéance : {frDate(i.due)} {late && <span className="font-semibold text-red-600">· en retard</span>} {i.paid && <span className="text-green-700">· payée</span>}</p>
            </div>
            <span className="font-bold">{money(i.amount)} {cur}</span>
            {!i.paid && i.phone && <button className="btn-ghost px-2 py-1 text-sm" onClick={() => relance(i)}>Relancer</button>}
            <button className="text-muted hover:text-red-600" onClick={() => del(i.id)}>✕</button>
          </div>
        ); })}
        {st.items.length === 0 && <p className="text-sm text-muted">Aucune facture enregistrée. Ajoutez-en une ci-dessus.</p>}
      </div>
    </div>
  );
}
