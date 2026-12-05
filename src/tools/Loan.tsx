"use client";
import { useState } from "react";
import { money, num } from "@/lib/format";
import PdfButton from "@/components/PdfButton";

export default function Loan() {
  const [amount, setAmount] = useState("");
  const [rate, setRate] = useState("");
  const [months, setMonths] = useState("12");
  const [show, setShow] = useState(false);

  const P = num(amount), n = Math.round(num(months)), r = num(rate) / 100 / 12;
  const pay = n > 0 ? (r > 0 ? (P * r) / (1 - Math.pow(1 + r, -n)) : P / n) : 0;
  const total = pay * n;
  const rows: { m: number; interest: number; principal: number; rest: number }[] = [];
  let rest = P;
  for (let m = 1; m <= Math.min(n, 360); m++) {
    const interest = rest * r, principal = pay - interest;
    rest = Math.max(0, rest - principal);
    rows.push({ m, interest, principal, rest });
  }
  const ready = P > 0 && n > 0;

  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-3">
        <label><span className="label">Montant emprunté</span>
          <input className="field" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} autoFocus /></label>
        <label><span className="label">Taux annuel (%)</span>
          <input className="field" inputMode="decimal" value={rate} onChange={(e) => setRate(e.target.value)} placeholder="Ex. 18" /></label>
        <label><span className="label">Durée (mois)</span>
          <input className="field" inputMode="numeric" value={months} onChange={(e) => setMonths(e.target.value)} /></label>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        {[["Mensualité", pay], ["Coût des intérêts", total - P], ["Total remboursé", total]].map(([l, v]) => (
          <div key={l as string} className="rounded-lg bg-brand-soft p-4">
            <p className="text-sm text-muted">{l}</p>
            <p className="mt-1 text-2xl font-bold">{ready ? money(v as number) : "—"}</p>
          </div>
        ))}
      </div>
      {ready && (
        <>
          <div className="flex flex-wrap gap-2">
            <button className="btn-ghost" onClick={() => setShow(!show)}>{show ? "Masquer" : "Voir"} le tableau de remboursement</button>
            <PdfButton ghost data={() => ({
              title: "Simulation de prêt", subtitle: new Date().toLocaleDateString("fr-FR"),
              sections: [
                { heading: "Paramètres", rows: [["Montant emprunté", money(P)], ["Taux annuel", (num(rate) || 0) + " %"], ["Durée", n + " mois"]] },
                { heading: "Résultat", rows: [["Mensualité", money(pay)], ["Coût des intérêts", money(total - P)], ["Total remboursé", money(total)]] },
                { heading: "Tableau de remboursement", lines: rows.map((x) => `Mois ${x.m} — Intérêts ${money(x.interest)} · Capital ${money(x.principal)} · Reste dû ${money(x.rest)}`) },
              ], filename: "simulation-pret",
            })} />
          </div>
          {show && (
            <div className="max-h-96 overflow-auto rounded-lg border border-line">
              <table className="w-full text-sm">
                <thead className="sticky top-0 bg-paper text-left"><tr><th className="p-2">Mois</th><th className="p-2 text-right">Intérêts</th><th className="p-2 text-right">Capital</th><th className="p-2 text-right">Reste dû</th></tr></thead>
                <tbody>{rows.map((x) => (
                  <tr key={x.m} className="border-t border-line"><td className="p-2">{x.m}</td><td className="p-2 text-right">{money(x.interest)}</td><td className="p-2 text-right">{money(x.principal)}</td><td className="p-2 text-right">{money(x.rest)}</td></tr>
                ))}</tbody>
              </table>
            </div>
          )}
        </>
      )}
      <p className="text-xs text-muted">Calcul à mensualités constantes, sans frais de dossier ni assurance. Demandez toujours l'offre écrite à votre banque.</p>
    </div>
  );
}
