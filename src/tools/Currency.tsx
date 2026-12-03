"use client";
import { useEffect, useState } from "react";
import { load, save } from "@/lib/storage";

type Code = "GNF" | "EUR" | "USD" | "CNY";
const CURRENCIES: { code: Code; name: string; symbol: string; flag: string }[] = [
  { code: "GNF", name: "Franc guinéen", symbol: "GNF", flag: "🇬🇳" },
  { code: "EUR", name: "Euro", symbol: "€", flag: "🇪🇺" },
  { code: "USD", name: "Dollar US", symbol: "$", flag: "🇺🇸" },
  { code: "CNY", name: "Yuan chinois", symbol: "¥", flag: "🇨🇳" },
];

// Valeur de 1 USD dans chaque monnaie. Valeurs de secours, remplacées dès que
// les taux du jour sont chargés ou modifiés par l'utilisateur.
const FALLBACK: Record<Code, number> = { USD: 1, EUR: 0.86, CNY: 7.1, GNF: 8700 };

interface Rates { values: Record<Code, number>; date: string; source: "jour" | "manuel" | "secours" }

const fmt = (n: number, code: Code) =>
  new Intl.NumberFormat("fr-FR", { maximumFractionDigits: code === "GNF" ? 0 : 2 }).format(n);

export default function Currency() {
  const [amount, setAmount] = useState("100");
  const [from, setFrom] = useState<Code>("EUR");
  const [rates, setRates] = useState<Rates>({ values: FALLBACK, date: "", source: "secours" });
  const [edit, setEdit] = useState(false);

  useEffect(() => {
    const saved = load<Rates | null>("taux", null);
    if (saved) setRates(saved);
    if (saved?.source === "manuel") return;
    fetch("https://open.er-api.com/v6/latest/USD")
      .then((r) => r.json())
      .then((d) => {
        if (d?.result !== "success") return;
        const v = { USD: 1, EUR: d.rates.EUR, CNY: d.rates.CNY, GNF: d.rates.GNF } as Record<Code, number>;
        if (Object.values(v).some((x) => !x)) return;
        const next: Rates = { values: v, date: new Date(d.time_last_update_unix * 1000).toLocaleDateString("fr-FR"), source: "jour" };
        setRates(next);
        save("taux", next);
      })
      .catch(() => {});
  }, []);

  const value = parseFloat(amount.replace(/\s/g, "").replace(",", ".")) || 0;
  const inUsd = value / rates.values[from];

  const setManual = (code: Code, perUsd: number) => {
    const next: Rates = { values: { ...rates.values, [code]: perUsd }, date: new Date().toLocaleDateString("fr-FR"), source: "manuel" };
    setRates(next);
    save("taux", next);
  };

  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row">
        <input
          className="field text-2xl font-semibold sm:flex-1"
          inputMode="decimal"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          aria-label="Montant"
          autoFocus
        />
        <select className="field sm:w-60" value={from} onChange={(e) => setFrom(e.target.value as Code)} aria-label="Monnaie de départ">
          {CURRENCIES.map((c) => (
            <option key={c.code} value={c.code}>{c.flag} {c.name} ({c.symbol})</option>
          ))}
        </select>
      </div>

      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        {CURRENCIES.filter((c) => c.code !== from).map((c) => (
          <div key={c.code} className="rounded-lg bg-brand-soft p-4">
            <p className="text-sm text-muted">{c.flag} {c.name}</p>
            <p className="mt-1 text-2xl font-bold">{fmt(inUsd * rates.values[c.code], c.code)} <span className="text-base font-semibold">{c.symbol}</span></p>
          </div>
        ))}
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 text-sm text-muted">
        <p>
          {rates.source === "jour" && `Taux du jour, mis à jour le ${rates.date}.`}
          {rates.source === "manuel" && `Vos taux, saisis le ${rates.date}.`}
          {rates.source === "secours" && "Taux approximatifs (hors connexion). Vérifiez avant une transaction."}
        </p>
        <button className="btn-ghost text-sm" onClick={() => setEdit(!edit)}>{edit ? "Fermer" : "Modifier les taux"}</button>
      </div>

      {edit && (
        <div className="mt-4 grid gap-3 rounded-lg border border-line p-4 sm:grid-cols-3">
          {(["GNF", "EUR", "CNY"] as Code[]).map((code) => (
            <label key={code}>
              <span className="label">1 $ = … {code}</span>
              <input className="field" inputMode="decimal" defaultValue={rates.values[code]}
                onBlur={(e) => { const n = parseFloat(e.target.value.replace(",", ".")); if (n > 0) setManual(code, n); }} />
            </label>
          ))}
          <p className="text-xs text-muted sm:col-span-3">Utile pour le taux du marché local. Vos taux restent enregistrés dans cet appareil.
            <button className="ml-2 underline" onClick={() => { save("taux", null); location.reload(); }}>Revenir aux taux du jour</button>
          </p>
        </div>
      )}
    </div>
  );
}
