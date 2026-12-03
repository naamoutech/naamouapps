"use client";
import { useEffect, useState } from "react";
import { load, save } from "@/lib/storage";
import { MONEYS, moneyLabel } from "@/lib/africa";

type Mode = "avion" | "bateau";
interface Settings { pricePerKg: string; pricePerM3: string; usdToGnf: string; extra: string; currency?: string; country?: string }

const n = (s: string) => parseFloat((s || "").replace(/\s/g, "").replace(",", ".")) || 0;
const money = (v: number, d = 0) => new Intl.NumberFormat("fr-FR", { maximumFractionDigits: d }).format(v);

export default function Freight() {
  const [mode, setMode] = useState<Mode>("avion");
  const [weight, setWeight] = useState("");
  const [dims, setDims] = useState({ l: "", w: "", h: "", qty: "1" });
  const [s, setS] = useState<Settings>({ pricePerKg: "", pricePerM3: "", usdToGnf: "", extra: "", currency: "XOF", country: "" });

  useEffect(() => {
    setS(load("fret", s));
    const taux = load<{ values?: Record<string, number> } | null>("taux-afrique", null);
    setS((p) => { const cur = p.currency || "XOF"; const r = taux?.values?.[cur]; return p.usdToGnf || !r ? p : { ...p, usdToGnf: String(Math.round(r)) }; });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const update = (k: keyof Settings, v: string) => {
    const next = { ...s, [k]: v };
    setS(next);
    save("fret", next);
  };

  // Volume en m³ à partir des dimensions en cm
  const volume = (n(dims.l) * n(dims.w) * n(dims.h) * (n(dims.qty) || 1)) / 1_000_000;
  // Poids volumétrique avion : volume (cm³) / 6000
  const volWeight = volume * 1_000_000 / 6000;
  const billedKg = Math.max(n(weight), volWeight);

  const freightUsd = mode === "avion" ? billedKg * n(s.pricePerKg) : volume * n(s.pricePerM3);
  const totalUsd = freightUsd + n(s.extra);
  const totalGnf = totalUsd * n(s.usdToGnf);
  const ready = mode === "avion" ? n(s.pricePerKg) > 0 && billedKg > 0 : n(s.pricePerM3) > 0 && volume > 0;

  return (
    <div className="grid gap-8 lg:grid-cols-2">
      <div className="space-y-5">
        <div className="grid grid-cols-2 gap-2 rounded-lg bg-paper p-1">
          {(["avion", "bateau"] as Mode[]).map((m) => (
            <button key={m} onClick={() => setMode(m)}
              className={`rounded-md py-2 font-semibold ${mode === m ? "bg-white text-brand shadow-sm" : "text-muted"}`}>
              {m === "avion" ? "✈️ Avion (au kg)" : "🚢 Bateau (au m³)"}
            </button>
          ))}
        </div>

        <div>
          <p className="label">Dimensions d'un carton (cm) et nombre de cartons</p>
          <div className="grid grid-cols-4 gap-2">
            <input className="field" inputMode="decimal" placeholder="Long." value={dims.l} onChange={(e) => setDims({ ...dims, l: e.target.value })} />
            <input className="field" inputMode="decimal" placeholder="Larg." value={dims.w} onChange={(e) => setDims({ ...dims, w: e.target.value })} />
            <input className="field" inputMode="decimal" placeholder="Haut." value={dims.h} onChange={(e) => setDims({ ...dims, h: e.target.value })} />
            <input className="field" inputMode="numeric" placeholder="Nb" value={dims.qty} onChange={(e) => setDims({ ...dims, qty: e.target.value })} />
          </div>
        </div>

        {mode === "avion" && (
          <label className="block">
            <span className="label">Poids total réel (kg)</span>
            <input className="field" inputMode="decimal" value={weight} onChange={(e) => setWeight(e.target.value)} />
          </label>
        )}

        <div className="rounded-lg border border-line p-4">
          <p className="mb-3 font-semibold">Tarifs de votre transitaire</p>
          <div className="grid gap-3 sm:grid-cols-2">
            {mode === "avion" ? (
              <label><span className="label">Prix par kg ($)</span>
                <input className="field" inputMode="decimal" value={s.pricePerKg} onChange={(e) => update("pricePerKg", e.target.value)} /></label>
            ) : (
              <label><span className="label">Prix par m³ ($)</span>
                <input className="field" inputMode="decimal" value={s.pricePerM3} onChange={(e) => update("pricePerM3", e.target.value)} /></label>
            )}
            <label><span className="label">Autres frais ($)</span>
              <input className="field" inputMode="decimal" placeholder="Dédouanement, livraison…" value={s.extra} onChange={(e) => update("extra", e.target.value)} /></label>
            <label><span className="label">Monnaie locale</span>
              <select className="field" value={s.currency || "XOF"} onChange={(e) => { const r = load<{ values?: Record<string, number> } | null>("taux-afrique", null)?.values?.[e.target.value]; const next = { ...s, currency: e.target.value, usdToGnf: r ? String(Math.round(r)) : "" }; setS(next); save("fret", next); }}>
                {MONEYS.filter((m) => !["USD", "EUR", "CNY", "AED"].includes(m.code)).map((m) => <option key={m.code} value={m.code}>{m.flag} {m.name}</option>)}
              </select></label>
            <label><span className="label">1 $ = … {moneyLabel(s.currency || "XOF")}</span>
              <input className="field" inputMode="decimal" value={s.usdToGnf} onChange={(e) => update("usdToGnf", e.target.value)} /></label>
          </div>
          <p className="mt-2 text-xs text-muted">Vos tarifs restent enregistrés dans cet appareil pour la prochaine fois.</p>
        </div>
      </div>

      <div className="rounded-xl bg-brand-soft p-6">
        <p className="text-sm font-medium text-muted">Coût total estimé</p>
        <p className="mt-1 text-4xl font-bold text-brand-dark">{ready ? `${money(totalGnf)} ${moneyLabel(s.currency || "XOF")}` : "—"}</p>
        <p className="mt-1 text-lg font-semibold">{ready ? `${money(totalUsd, 2)} $` : "Remplissez les champs à gauche"}</p>
        <dl className="mt-6 space-y-2 text-sm">
          <div className="flex justify-between"><dt className="text-muted">Volume</dt><dd className="font-medium">{money(volume, 3)} m³</dd></div>
          {mode === "avion" && <>
            <div className="flex justify-between"><dt className="text-muted">Poids volumétrique</dt><dd className="font-medium">{money(volWeight, 1)} kg</dd></div>
            <div className="flex justify-between"><dt className="text-muted">Poids facturé (le plus grand)</dt><dd className="font-medium">{money(billedKg, 1)} kg</dd></div>
          </>}
          <div className="flex justify-between"><dt className="text-muted">Fret</dt><dd className="font-medium">{money(freightUsd, 2)} $</dd></div>
          <div className="flex justify-between"><dt className="text-muted">Autres frais</dt><dd className="font-medium">{money(n(s.extra), 2)} $</dd></div>
        </dl>
        <p className="mt-6 text-xs text-muted">
          En avion, on paie le plus grand entre le poids réel et le poids volumétrique (longueur × largeur × hauteur ÷ 6000).
          Estimation indicative : confirmez toujours avec votre transitaire.
        </p>
      </div>
    </div>
  );
}
