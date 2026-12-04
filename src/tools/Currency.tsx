"use client";
import { useEffect, useState } from "react";
import { load, save } from "@/lib/storage";
import { MONEYS, money } from "@/lib/africa";

// Valeur approximative de 1 USD (secours hors connexion), remplacée par les taux du jour dès qu'ils sont chargés
const FALLBACK: Record<string, number> = { USD: 1, EUR: 0.86, CNY: 7.1, GNF: 8650, XOF: 565, XAF: 565, NGN: 1500, GHS: 11, KES: 129, MAD: 9.2, ZAR: 17.5, EGP: 48 };
interface Rates { values: Record<string, number>; date: string; source: "jour" | "manuel" | "secours" }
const DEFAULT_TARGETS = ["GNF", "XOF", "NGN", "EUR", "USD", "CNY"];

const fmt = (n: number) => new Intl.NumberFormat("fr-FR", { maximumFractionDigits: n >= 100 ? 0 : 2 }).format(n);

export default function Currency() {
  const [amount, setAmount] = useState("100");
  const [from, setFrom] = useState("GNF");
  const [targets, setTargets] = useState<string[]>(DEFAULT_TARGETS);
  const [rates, setRates] = useState<Rates>({ values: FALLBACK, date: "", source: "secours" });
  const [edit, setEdit] = useState(false);
  const [pick, setPick] = useState(false);

  useEffect(() => {
    setTargets(load("devises-choisies", DEFAULT_TARGETS));
    setFrom(load("devise-depart", "GNF"));
    const saved = load<Rates | null>("taux-afrique", null);
    if (saved) setRates(saved);
    if (saved?.source === "manuel") return;
    fetch("https://open.er-api.com/v6/latest/USD").then((r) => r.json()).then((d) => {
      if (d?.result !== "success") return;
      const v: Record<string, number> = {};
      for (const m of MONEYS) if (d.rates[m.code]) v[m.code] = d.rates[m.code];
      const next: Rates = { values: { ...FALLBACK, ...v }, date: new Date(d.time_last_update_unix * 1000).toLocaleDateString("fr-FR"), source: "jour" };
      setRates(next); save("taux-afrique", next);
    }).catch(() => {});
  }, []);

  const value = parseFloat(amount.replace(/\s/g, "").replace(",", ".")) || 0;
  const rFrom = rates.values[from];
  const toggle = (c: string) => { const n = targets.includes(c) ? targets.filter((x) => x !== c) : [...targets, c]; setTargets(n); save("devises-choisies", n); };
  const setManual = (code: string, perUsd: number) => { const next: Rates = { values: { ...rates.values, [code]: perUsd }, date: new Date().toLocaleDateString("fr-FR"), source: "manuel" }; setRates(next); save("taux-afrique", next); };
  const regions = [...new Set(MONEYS.map((m) => m.region))];

  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row">
        <input className="field text-2xl font-semibold sm:flex-1" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} aria-label="Montant" autoFocus />
        <select className="field sm:w-72" value={from} onChange={(e) => { setFrom(e.target.value); save("devise-depart", e.target.value); }} aria-label="Monnaie de départ">
          {regions.map((r) => <optgroup key={r} label={r}>{MONEYS.filter((m) => m.region === r).map((m) => <option key={m.code} value={m.code}>{m.flag} {m.name} ({m.code})</option>)}</optgroup>)}
        </select>
      </div>

      <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {targets.filter((c) => c !== from).map((c) => {
          const m = money(c)!, r = rates.values[c];
          return (
            <div key={c} className="rounded-lg bg-brand-soft p-4">
              <p className="text-sm text-muted">{m.flag} {m.name}</p>
              <p className="mt-1 text-2xl font-bold">{r && rFrom ? fmt((value / rFrom) * r) : "—"} <span className="text-base font-semibold">{m.symbol}</span></p>
              {!r && <p className="text-xs text-muted">Taux disponible avec une connexion internet.</p>}
            </div>
          );
        })}
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <button className="btn-ghost text-sm" onClick={() => setPick(!pick)}>{pick ? "Fermer" : "➕ Choisir les monnaies affichées"}</button>
        <button className="btn-ghost text-sm" onClick={() => setEdit(!edit)}>{edit ? "Fermer" : "Modifier les taux"}</button>
      </div>
      {pick && (
        <div className="mt-3 space-y-3 rounded-lg border border-line p-4">
          {regions.map((r) => (
            <div key={r}><p className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted">{r}</p>
              <div className="flex flex-wrap gap-1.5">{MONEYS.filter((m) => m.region === r).map((m) => (
                <button key={m.code} onClick={() => toggle(m.code)} className={`rounded-full border px-3 py-1 text-sm ${targets.includes(m.code) ? "border-brand bg-brand text-white" : "border-line bg-white"}`}>{m.flag} {m.code}</button>
              ))}</div></div>
          ))}
        </div>
      )}
      {edit && (
        <div className="mt-3 grid gap-3 rounded-lg border border-line p-4 sm:grid-cols-3">
          {targets.filter((c) => c !== "USD").map((code) => (
            <label key={code}><span className="label">1 $ = … {code}</span>
              <input className="field" inputMode="decimal" defaultValue={rates.values[code] || ""} onBlur={(e) => { const n = parseFloat(e.target.value.replace(",", ".")); if (n > 0) setManual(code, n); }} /></label>
          ))}
          <p className="text-xs text-muted sm:col-span-3">Utile pour le taux du marché local. <button className="underline" onClick={() => { save("taux-afrique", null); location.reload(); }}>Revenir aux taux du jour</button></p>
        </div>
      )}
      <p className="mt-4 text-sm text-muted">
        {rates.source === "jour" && `Taux du jour, mis à jour le ${rates.date}.`}
        {rates.source === "manuel" && `Vos taux, saisis le ${rates.date}.`}
        {rates.source === "secours" && "Taux approximatifs (hors connexion). Vérifiez avant une transaction."}
        {" "}{MONEYS.length} monnaies disponibles, dont toutes les grandes monnaies africaines.
      </p>
    </div>
  );
}
