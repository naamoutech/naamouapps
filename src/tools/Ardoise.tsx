"use client";
import { useEffect, useState } from "react";
import { load, save } from "@/lib/storage";
import { money, num } from "@/lib/format";
import { MONEYS, moneyLabel } from "@/lib/africa";

// Ardoise / crédits clients : suivre qui a acheté à crédit et combien il doit.
interface Entry { id: string; date: string; label: string; amount: number; type: "credit" | "paiement" }
interface Client { id: string; name: string; phone: string; entries: Entry[] }
interface Store { currency: string; clients: Client[] }

const uid = () => Math.random().toString(36).slice(2, 9);
const todayIso = () => new Date().toISOString().slice(0, 10);
const frDate = (s: string) => { const [y, m, d] = s.split("-"); return `${d}/${m}/${y}`; };
const balance = (c: Client) => c.entries.reduce((a, e) => a + (e.type === "credit" ? e.amount : -e.amount), 0);

export default function Ardoise() {
  const [st, setSt] = useState<Store>({ currency: "XOF", clients: [] });
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);
  const [form, setForm] = useState({ label: "", amount: "", type: "credit" as "credit" | "paiement" });

  useEffect(() => { setSt(load("ardoise", { currency: "XOF", clients: [] })); }, []);
  const persist = (s: Store) => { setSt(s); save("ardoise", s); };
  const cur = moneyLabel(st.currency);

  const addClient = () => { if (!name.trim()) return; const c: Client = { id: uid(), name: name.trim(), phone: phone.trim(), entries: [] }; persist({ ...st, clients: [...st.clients, c] }); setName(""); setPhone(""); setOpenId(c.id); };
  const addEntry = (c: Client) => { const a = num(form.amount); if (!a) return; const e: Entry = { id: uid(), date: todayIso(), label: form.label.trim() || (form.type === "credit" ? "Achat" : "Versement"), amount: a, type: form.type }; persist({ ...st, clients: st.clients.map((x) => (x.id === c.id ? { ...x, entries: [e, ...x.entries] } : x)) }); setForm({ label: "", amount: "", type: form.type }); };
  const delEntry = (c: Client, id: string) => persist({ ...st, clients: st.clients.map((x) => (x.id === c.id ? { ...x, entries: x.entries.filter((e) => e.id !== id) } : x)) });
  const delClient = (id: string) => { if (confirm("Supprimer ce client et son ardoise ?")) { persist({ ...st, clients: st.clients.filter((x) => x.id !== id) }); setOpenId(null); } };
  const relance = (c: Client) => { const b = balance(c); const msg = `Bonjour ${c.name}, petit rappel : votre solde chez nous est de ${money(b)} ${cur}. Merci.`; window.open(`https://wa.me/${c.phone.replace(/\D/g, "")}?text=${encodeURIComponent(msg)}`, "_blank"); };

  const total = st.clients.reduce((a, c) => a + balance(c), 0);
  const open = st.clients.find((c) => c.id === openId);

  return (
    <div>
      <div className="flex flex-wrap items-center gap-3 rounded-xl bg-brand-soft p-4">
        <div><p className="text-sm text-muted">Total dû par les clients</p><p className="text-2xl font-bold text-brand-dark">{money(total)} {cur}</p></div>
        <label className="ml-auto text-sm">Monnaie
          <select className="field mt-1 py-1.5" value={st.currency} onChange={(e) => persist({ ...st, currency: e.target.value })}>{MONEYS.filter((m) => !["USD", "CNY", "AED"].includes(m.code)).map((m) => <option key={m.code} value={m.code}>{m.flag} {m.name}</option>)}</select>
        </label>
      </div>

      <div className="mt-5 flex flex-col gap-2 sm:flex-row">
        <input className="field" value={name} onChange={(e) => setName(e.target.value)} placeholder="Nom du client" onKeyDown={(e) => e.key === "Enter" && addClient()} />
        <input className="field sm:w-56" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Téléphone (ex. 221 77…)" />
        <button className="btn whitespace-nowrap" onClick={addClient}>+ Ajouter</button>
      </div>

      <div className="mt-4 space-y-2">
        {st.clients.length === 0 && <p className="text-sm text-muted">Aucun client pour le moment. Ajoutez votre premier client ci-dessus.</p>}
        {st.clients.map((c) => { const b = balance(c); return (
          <div key={c.id} className="rounded-xl border border-line">
            <div className="flex items-center gap-3 p-3">
              <button className="flex-1 text-left" onClick={() => setOpenId(openId === c.id ? null : c.id)}>
                <span className="font-semibold">{c.name}</span>
                <span className={`ml-2 text-sm font-bold ${b > 0 ? "text-red-600" : "text-green-700"}`}>{money(b)} {cur}</span>
              </button>
              {c.phone && b > 0 && <button className="btn-ghost px-2 py-1 text-sm" onClick={() => relance(c)} title="Relancer sur WhatsApp">WhatsApp</button>}
              <button className="btn-ghost px-2 py-1 text-sm" onClick={() => setOpenId(openId === c.id ? null : c.id)}>{openId === c.id ? "Fermer" : "Ouvrir"}</button>
            </div>
            {openId === c.id && (
              <div className="border-t border-line p-3">
                <div className="flex flex-col gap-2 sm:flex-row">
                  <div className="flex gap-1 rounded-lg bg-paper p-1">
                    {(["credit", "paiement"] as const).map((t) => <button key={t} onClick={() => setForm({ ...form, type: t })} className={`rounded-md px-3 py-1.5 text-sm font-medium ${form.type === t ? "bg-white text-brand shadow-sm" : "text-muted"}`}>{t === "credit" ? "Crédit (achat)" : "Paiement reçu"}</button>)}
                  </div>
                  <input className="field flex-1" value={form.label} onChange={(e) => setForm({ ...form, label: e.target.value })} placeholder="Libellé (ex. 2 sacs de riz)" />
                  <input className="field sm:w-32" inputMode="numeric" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} placeholder="Montant" onKeyDown={(e) => e.key === "Enter" && addEntry(c)} />
                  <button className="btn whitespace-nowrap" onClick={() => addEntry(c)}>Enregistrer</button>
                </div>
                <div className="mt-3 space-y-1">
                  {c.entries.map((e) => (
                    <div key={e.id} className="flex items-center gap-2 text-sm">
                      <span className="text-muted">{frDate(e.date)}</span><span className="flex-1">{e.label}</span>
                      <span className={e.type === "credit" ? "text-red-600" : "text-green-700"}>{e.type === "credit" ? "+" : "−"}{money(e.amount)} {cur}</span>
                      <button className="text-muted hover:text-red-600" onClick={() => delEntry(c, e.id)}>✕</button>
                    </div>
                  ))}
                  {c.entries.length === 0 && <p className="text-sm text-muted">Aucun mouvement. Ajoutez un crédit ou un paiement.</p>}
                </div>
                <button className="mt-3 text-xs text-red-600 underline" onClick={() => delClient(c.id)}>Supprimer ce client</button>
              </div>
            )}
          </div>
        ); })}
      </div>
      {open && null}
      <p className="mt-4 text-xs text-muted">Les ardoises sont gardées dans cet appareil. Pensez à ne pas vider les données de votre navigateur.</p>
    </div>
  );
}
