"use client";
import { useEffect, useState } from "react";
import A4Preview from "@/components/A4Preview";
import DocActions from "@/components/DocActions";
import { load, save } from "@/lib/storage";
import { money, num, enLettres } from "@/lib/format";
import { moneyLabel, moneyWords, MONEYS } from "@/lib/africa";

interface Data { bailleur: string; bailleurInfo: string; locataire: string; bien: string; periode: string; loyer: string; charges: string; mode: string; lieu: string; date: string; numero: string; currency: string }
const DEF: Data = { bailleur: "", bailleurInfo: "", locataire: "", bien: "", periode: "", loyer: "", charges: "", mode: "Espèces", lieu: "", date: "", numero: "", currency: "GNF" };
const words = (cur: string, n: number) => `${enLettres(n)}${/(million|milliard)s?$/.test(enLettres(n)) ? " de" : ""} ${moneyWords(cur === "FCFA" ? "XOF" : cur)}`;

function Paper({ d }: { d: Data }) {
  const cur = moneyLabel(d.currency); const total = num(d.loyer) + num(d.charges);
  return (
    <div style={{ padding: "18mm", fontFamily: "Arial, Helvetica, sans-serif", fontSize: "11pt", color: "#1c1917", minHeight: "297mm", lineHeight: 1.7 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", borderBottom: "2px solid #0a4aa3", paddingBottom: "4mm" }}>
        <div><div style={{ fontWeight: 700, fontSize: "13pt" }}>{d.bailleur || "Bailleur"}</div><div style={{ whiteSpace: "pre-wrap", fontSize: "9pt", color: "#57534e" }}>{d.bailleurInfo}</div></div>
        <div style={{ textAlign: "right" }}><div style={{ fontSize: "17pt", fontWeight: 300 }}>QUITTANCE DE LOYER</div>{d.numero && <div style={{ fontSize: "10pt" }}>N° {d.numero}</div>}</div>
      </div>
      <div style={{ marginTop: "8mm", background: "#eef4fd", border: "1px solid #0a4aa3", borderRadius: "6px", padding: "5mm", display: "flex", justifyContent: "space-between", fontSize: "13pt", fontWeight: 800 }}>
        <span>MONTANT REÇU</span><span>{money(total)} {cur}</span>
      </div>
      <p style={{ marginTop: "8mm" }}>
        Je soussigné(e) <b>{d.bailleur || "…"}</b>, bailleur, reconnais avoir reçu de <b>{d.locataire || "…"}</b>, locataire, la somme de <b>{money(total)} {cur}</b> ({words(d.currency, total)}),
        {num(d.charges) > 0 ? ` dont ${money(num(d.loyer))} ${cur} de loyer et ${money(num(d.charges))} ${cur} de charges,` : ""} au titre de la location du bien situé à <b>{d.bien || "…"}</b>, pour la période <b>{d.periode || "…"}</b>.
      </p>
      <p>Cette quittance est délivrée sous réserve de tous mes droits et sans préjudice des loyers antérieurs. Paiement reçu par {d.mode}.</p>
      <p style={{ marginTop: "6mm" }}>Fait à {d.lieu || "…"}, le {d.date || "…"}.</p>
      <div style={{ marginTop: "18mm", textAlign: "right", fontSize: "10pt" }}>Le bailleur<br /><br />_____________________</div>
    </div>
  );
}

export default function RentReceipt() {
  const [d, setD] = useState<Data>(DEF);
  useEffect(() => { setD({ ...DEF, ...load<Partial<Data>>("quittance-loyer", {}) }); }, []);
  const up = (p: Partial<Data>) => { const n = { ...d, ...p }; setD(n); save("quittance-loyer", n); };
  const f = (k: keyof Data, label: string, ph = "", numeric = false) => <label className="block"><span className="label">{label}</span><input className="field" inputMode={numeric ? "numeric" : undefined} value={d[k]} onChange={(e) => up({ [k]: e.target.value } as Partial<Data>)} placeholder={ph} /></label>;
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,340px)_minmax(0,1fr)]">
      <div className="space-y-3">
        {f("bailleur", "Bailleur (propriétaire)", "Nom du propriétaire")}
        <label className="block"><span className="label">Coordonnées bailleur</span><textarea className="field h-16" value={d.bailleurInfo} onChange={(e) => up({ bailleurInfo: e.target.value })} placeholder="Adresse, téléphone…" /></label>
        {f("locataire", "Locataire", "Nom du locataire")}
        {f("bien", "Logement loué", "Quartier, commune, repère")}
        {f("periode", "Période", "Décembre 2026 / du 01 au 31")}
        <div className="grid grid-cols-2 gap-3">{f("loyer", "Loyer", "", true)}{f("charges", "Charges (facultatif)", "", true)}</div>
        <div className="grid grid-cols-2 gap-3">
          <label className="block"><span className="label">Monnaie</span><select className="field" value={d.currency} onChange={(e) => up({ currency: e.target.value })}>{MONEYS.filter((m) => !["USD", "CNY", "AED"].includes(m.code)).map((m) => <option key={m.code} value={m.code}>{m.flag} {m.code}</option>)}</select></label>
          {f("mode", "Mode de paiement")}
        </div>
        <div className="grid grid-cols-2 gap-3">{f("lieu", "Fait à", "Conakry")}{f("date", "Le", "04/12/2026")}</div>
        {f("numero", "N° de quittance (facultatif)")}
      </div>
      <div>
        <A4Preview sign="quittance-loyer"><Paper d={d} /></A4Preview>
        <DocActions name={`quittance-${(d.locataire || "loyer").replace(/\s+/g, "-")}`} />
      </div>
    </div>
  );
}
