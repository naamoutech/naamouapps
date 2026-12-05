"use client";
import { useState } from "react";
import { money, num } from "@/lib/format";
import PdfButton from "@/components/PdfButton";

export default function Margin() {
  const [cost, setCost] = useState("");
  const [fees, setFees] = useState("");
  const [target, setTarget] = useState("30");
  const [price, setPrice] = useState("");
  const [qty, setQty] = useState("1");

  const unitCost = num(cost) + num(fees);
  const t = num(target) / 100;
  const suggested = t < 1 ? unitCost / (1 - t) : 0;
  const p = num(price);
  const profit = p - unitCost;
  const marginReal = p > 0 ? (profit / p) * 100 : 0;
  const markup = unitCost > 0 ? (profit / unitCost) * 100 : 0;
  const q = num(qty) || 1;

  return (
    <div className="grid gap-8 lg:grid-cols-2">
      <div className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <label><span className="label">Prix d'achat par unité</span>
            <input className="field" inputMode="decimal" value={cost} onChange={(e) => setCost(e.target.value)} autoFocus /></label>
          <label><span className="label">Frais par unité (transport, douane…)</span>
            <input className="field" inputMode="decimal" value={fees} onChange={(e) => setFees(e.target.value)} /></label>
        </div>
        <label className="block"><span className="label">Marge voulue (% du prix de vente)</span>
          <input className="field" inputMode="decimal" value={target} onChange={(e) => setTarget(e.target.value)} /></label>
        <div className="rounded-lg bg-brand-soft p-4">
          <p className="text-sm text-muted">Prix de vente conseillé</p>
          <p className="text-3xl font-bold text-brand-dark">{unitCost > 0 ? money(suggested) : "—"}</p>
          <button className="mt-2 text-sm font-medium text-brand underline" onClick={() => setPrice(String(Math.round(suggested)))} disabled={!unitCost}>Utiliser ce prix ↓</button>
        </div>
      </div>
      <div className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <label><span className="label">Votre prix de vente</span>
            <input className="field" inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} /></label>
          <label><span className="label">Quantité vendue</span>
            <input className="field" inputMode="numeric" value={qty} onChange={(e) => setQty(e.target.value)} /></label>
        </div>
        <dl className="space-y-2 rounded-lg border border-line p-4 text-sm">
          <div className="flex justify-between"><dt className="text-muted">Coût de revient unitaire</dt><dd className="font-medium">{money(unitCost)}</dd></div>
          <div className="flex justify-between"><dt className="text-muted">Bénéfice par unité</dt><dd className={`font-semibold ${profit < 0 ? "text-red-600" : ""}`}>{money(profit)}</dd></div>
          <div className="flex justify-between"><dt className="text-muted">Marge réelle (sur le prix de vente)</dt><dd className="font-medium">{money(marginReal, 1)} %</dd></div>
          <div className="flex justify-between"><dt className="text-muted">Coefficient (sur le coût)</dt><dd className="font-medium">+{money(markup, 1)} %</dd></div>
          <div className="flex justify-between border-t border-line pt-2"><dt className="font-semibold">Bénéfice total</dt><dd className={`text-lg font-bold ${profit < 0 ? "text-red-600" : "text-brand-dark"}`}>{money(profit * q)}</dd></div>
        </dl>
        {p > 0 && profit < 0 && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">Attention : à ce prix, vous vendez à perte.</p>}
        <PdfButton data={() => unitCost > 0 ? ({
          title: "Marge et prix de vente", subtitle: new Date().toLocaleDateString("fr-FR"),
          sections: [
            { heading: "Coûts", rows: [["Prix d'achat unitaire", money(num(cost))], ["Frais unitaires", money(num(fees))], ["Coût de revient unitaire", money(unitCost)]] },
            { heading: "Prix de vente", rows: [["Marge voulue", (num(target) || 0) + " %"], ["Prix de vente conseillé", money(suggested)]] },
            ...(p > 0 ? [{ heading: "Analyse de votre prix", rows: [["Votre prix de vente", money(p)], ["Bénéfice par unité", money(profit)], ["Marge réelle", money(marginReal, 1) + " %"], ["Quantité vendue", String(q)], ["Bénéfice total", money(profit * q)]] as [string, string][] }] : []),
          ], filename: "marge-prix-de-vente",
        }) : null} />
      </div>
    </div>
  );
}
