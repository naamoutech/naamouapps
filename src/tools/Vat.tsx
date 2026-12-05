"use client";
import { useState } from "react";
import { money, num } from "@/lib/format";
import PdfButton from "@/components/PdfButton";

export default function Vat() {
  const [amount, setAmount] = useState("");
  const [mode, setMode] = useState<"ht" | "ttc">("ht");
  const [rate, setRate] = useState("18");
  const r = num(rate) / 100;
  const a = num(amount);
  const ht = mode === "ht" ? a : a / (1 + r);
  const ttc = mode === "ht" ? a * (1 + r) : a;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-2 rounded-lg bg-paper p-1 sm:w-96">
        {(["ht", "ttc"] as const).map((m) => (
          <button key={m} onClick={() => setMode(m)} className={`rounded-md py-2 font-semibold ${mode === m ? "bg-white text-brand shadow-sm" : "text-muted"}`}>
            J'ai un montant {m.toUpperCase()}
          </button>
        ))}
      </div>
      <div className="grid gap-4 sm:grid-cols-[1fr_160px]">
        <label><span className="label">Montant {mode.toUpperCase()}</span>
          <input className="field text-2xl font-semibold" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} autoFocus /></label>
        <label><span className="label">Taux de TVA (%)</span>
          <input className="field text-2xl" inputMode="decimal" value={rate} onChange={(e) => setRate(e.target.value)} /></label>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        {[["Hors taxe (HT)", ht], ["TVA", ttc - ht], ["Toutes taxes (TTC)", ttc]].map(([l, v]) => (
          <div key={l as string} className="rounded-lg bg-brand-soft p-4">
            <p className="text-sm text-muted">{l}</p>
            <p className="mt-1 text-2xl font-bold">{money(v as number, 2)}</p>
          </div>
        ))}
      </div>
      <PdfButton data={() => a > 0 ? ({ title: "Calcul de TVA", subtitle: new Date().toLocaleDateString("fr-FR"), sections: [{ heading: "Résultat", rows: [["Taux de TVA", (num(rate) || 0) + " %"], ["Hors taxe (HT)", money(ht, 2)], ["TVA", money(ttc - ht, 2)], ["Toutes taxes (TTC)", money(ttc, 2)]] }], filename: "calcul-tva" }) : null} />
      <p className="text-xs text-muted">Le taux varie d'un pays à l'autre (par exemple 18 % en Guinée, au Sénégal ou en Côte d'Ivoire). Vérifiez le taux qui s'applique dans votre pays et à votre activité.</p>
    </div>
  );
}
