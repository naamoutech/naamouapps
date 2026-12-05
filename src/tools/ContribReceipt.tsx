"use client";
import { useEffect, useState } from "react";
import A4Preview from "@/components/A4Preview";
import DocActions from "@/components/DocActions";
import { load, save } from "@/lib/storage";
import { money, num, enLettres } from "@/lib/format";
import { moneyLabel, moneyWords, MONEYS } from "@/lib/africa";

interface Data { orga: string; orgaInfo: string; membre: string; motif: string; montant: string; periode: string; mode: string; numero: string; recuPar: string; lieu: string; date: string; currency: string }
const DEF: Data = { orga: "", orgaInfo: "", membre: "", motif: "Cotisation", montant: "", periode: "", mode: "Espèces", numero: "", recuPar: "", lieu: "", date: "", currency: "GNF" };
const words = (cur: string, n: number) => `${enLettres(n)}${/(million|milliard)s?$/.test(enLettres(n)) ? " de" : ""} ${moneyWords(cur === "FCFA" ? "XOF" : cur)}`;

function Paper({ d }: { d: Data }) {
  const cur = moneyLabel(d.currency); const m = num(d.montant);
  const line = (k: string, v: string) => <div style={{ display: "flex", justifyContent: "space-between", padding: "2.4mm 0", borderBottom: "1px solid #ede9e6" }}><span style={{ color: "#78716c" }}>{k}</span><span style={{ fontWeight: 600 }}>{v || "—"}</span></div>;
  return (
    <div style={{ padding: "18mm", fontFamily: "Arial, Helvetica, sans-serif", fontSize: "11pt", color: "#1c1917", minHeight: "297mm" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", borderBottom: "2px solid #0a4aa3", paddingBottom: "4mm" }}>
        <div><div style={{ fontWeight: 700, fontSize: "13pt" }}>{d.orga || "Organisation / Association"}</div><div style={{ whiteSpace: "pre-wrap", fontSize: "9pt", color: "#57534e" }}>{d.orgaInfo}</div></div>
        <div style={{ textAlign: "right" }}><div style={{ fontSize: "16pt", fontWeight: 300 }}>REÇU</div>{d.numero && <div style={{ fontSize: "10pt" }}>N° {d.numero}</div>}</div>
      </div>
      <div style={{ marginTop: "8mm", background: "#eef4fd", border: "1px solid #0a4aa3", borderRadius: "6px", padding: "5mm", display: "flex", justifyContent: "space-between", fontSize: "14pt", fontWeight: 800 }}>
        <span>MONTANT REÇU</span><span>{money(m)} {cur}</span>
      </div>
      <div style={{ marginTop: "8mm" }}>
        {line("Reçu de", d.membre)}
        {line("Motif", d.motif)}
        {line("Période concernée", d.periode)}
        {line("Mode de paiement", d.mode)}
      </div>
      <p style={{ marginTop: "6mm", fontSize: "9.5pt", color: "#57534e" }}>Soit {words(d.currency, m)}.</p>
      <p style={{ marginTop: "4mm" }}>Fait à {d.lieu || "…"}, le {d.date || "…"}.</p>
      <div style={{ marginTop: "16mm", textAlign: "right", fontSize: "10pt" }}>{d.recuPar ? `Reçu par : ${d.recuPar}` : "Le trésorier"}<br /><br />_____________________</div>
    </div>
  );
}

export default function ContribReceipt() {
  const [d, setD] = useState<Data>(DEF);
  useEffect(() => { setD({ ...DEF, ...load<Partial<Data>>("recu-cotisation", {}) }); }, []);
  const up = (p: Partial<Data>) => { const n = { ...d, ...p }; setD(n); save("recu-cotisation", n); };
  const f = (k: keyof Data, label: string, ph = "", numeric = false) => <label className="block"><span className="label">{label}</span><input className="field" inputMode={numeric ? "numeric" : undefined} value={d[k]} onChange={(e) => up({ [k]: e.target.value } as Partial<Data>)} placeholder={ph} /></label>;
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,340px)_minmax(0,1fr)]">
      <div className="space-y-3">
        {f("orga", "Organisation / association", "Nom du groupe")}
        <label className="block"><span className="label">Coordonnées (en-tête)</span><textarea className="field h-14" value={d.orgaInfo} onChange={(e) => up({ orgaInfo: e.target.value })} placeholder="Adresse, téléphone…" /></label>
        {f("membre", "Reçu de (membre / donateur)")}
        <div className="grid grid-cols-2 gap-3">
          <label className="block"><span className="label">Motif</span><select className="field" value={d.motif} onChange={(e) => up({ motif: e.target.value })}>{["Cotisation", "Don", "Adhésion", "Tontine", "Participation", "Autre"].map((x) => <option key={x}>{x}</option>)}</select></label>
          {f("periode", "Période", "Décembre 2026")}
        </div>
        <div className="grid grid-cols-2 gap-3">{f("montant", "Montant", "", true)}
          <label className="block"><span className="label">Monnaie</span><select className="field" value={d.currency} onChange={(e) => up({ currency: e.target.value })}>{MONEYS.filter((m) => !["USD", "CNY", "AED"].includes(m.code)).map((m) => <option key={m.code} value={m.code}>{m.flag} {m.code}</option>)}</select></label>
        </div>
        <div className="grid grid-cols-2 gap-3">{f("mode", "Mode de paiement")}{f("numero", "N° de reçu")}</div>
        {f("recuPar", "Reçu par (trésorier)")}
        <div className="grid grid-cols-2 gap-3">{f("lieu", "Fait à", "Conakry")}{f("date", "Le", "04/12/2026")}</div>
      </div>
      <div>
        <A4Preview sign="recu-cotisation"><Paper d={d} /></A4Preview>
        <DocActions name={`recu-${(d.membre || "cotisation").replace(/\s+/g, "-")}`} />
      </div>
    </div>
  );
}
