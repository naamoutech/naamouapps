"use client";
import { useEffect, useState } from "react";
import A4Preview from "@/components/A4Preview";
import DocActions from "@/components/DocActions";
import { load, save } from "@/lib/storage";
import { money, num, enLettres } from "@/lib/format";
import { moneyLabel, moneyWords, MONEYS } from "@/lib/africa";

interface Data { debiteur: string; debiteurInfo: string; creancier: string; montant: string; motif: string; echeance: string; modalites: string; temoin: string; lieu: string; date: string; currency: string }
const DEF: Data = { debiteur: "", debiteurInfo: "", creancier: "", montant: "", motif: "", echeance: "", modalites: "", temoin: "", lieu: "", date: "", currency: "GNF" };
const words = (cur: string, n: number) => `${enLettres(n)}${/(million|milliard)s?$/.test(enLettres(n)) ? " de" : ""} ${moneyWords(cur === "FCFA" ? "XOF" : cur)}`;

function Paper({ d }: { d: Data }) {
  const cur = moneyLabel(d.currency); const m = num(d.montant);
  return (
    <div style={{ padding: "18mm", fontFamily: "Arial, Helvetica, sans-serif", fontSize: "11pt", color: "#1c1917", minHeight: "297mm", lineHeight: 1.8 }}>
      <div style={{ textAlign: "center", borderBottom: "2px solid #0a4aa3", paddingBottom: "4mm" }}>
        <div style={{ fontSize: "18pt", fontWeight: 300 }}>RECONNAISSANCE DE DETTE</div>
      </div>
      <p style={{ marginTop: "10mm" }}>
        Je soussigné(e) <b>{d.debiteur || "…"}</b>{d.debiteurInfo ? ` (${d.debiteurInfo})` : ""}, reconnais devoir à <b>{d.creancier || "…"}</b> la somme de <b>{money(m)} {cur}</b> (<i>{words(d.currency, m)}</i>){d.motif ? `, au titre de : ${d.motif}` : ""}.
      </p>
      <p>Je m&apos;engage à rembourser cette somme {d.echeance ? <>au plus tard le <b>{d.echeance}</b></> : "selon les modalités convenues"}{d.modalites ? ` (${d.modalites})` : ""}.</p>
      <p>La présente reconnaissance est établie pour servir et valoir ce que de droit.</p>
      <p style={{ marginTop: "8mm" }}>Fait à {d.lieu || "…"}, le {d.date || "…"}.</p>
      <div style={{ marginTop: "16mm", display: "flex", justifyContent: "space-between", fontSize: "10pt" }}>
        <div>{d.temoin ? <>Témoin : {d.temoin}<br /><br />_____________________</> : ""}</div>
        <div style={{ textAlign: "right" }}>Le débiteur (lu et approuvé)<br /><br />_____________________</div>
      </div>
    </div>
  );
}

export default function DebtAck() {
  const [d, setD] = useState<Data>(DEF);
  useEffect(() => { setD({ ...DEF, ...load<Partial<Data>>("reconnaissance-dette", {}) }); }, []);
  const up = (p: Partial<Data>) => { const n = { ...d, ...p }; setD(n); save("reconnaissance-dette", n); };
  const f = (k: keyof Data, label: string, ph = "", numeric = false) => <label className="block"><span className="label">{label}</span><input className="field" inputMode={numeric ? "numeric" : undefined} value={d[k]} onChange={(e) => up({ [k]: e.target.value } as Partial<Data>)} placeholder={ph} /></label>;
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,340px)_minmax(0,1fr)]">
      <div className="space-y-3">
        {f("debiteur", "Débiteur (qui doit)", "Nom de l'emprunteur")}
        <label className="block"><span className="label">Coordonnées / pièce (facultatif)</span><textarea className="field h-14" value={d.debiteurInfo} onChange={(e) => up({ debiteurInfo: e.target.value })} placeholder="CNI n°, adresse, téléphone…" /></label>
        {f("creancier", "Créancier (qui prête)", "Nom du prêteur")}
        <div className="grid grid-cols-2 gap-3">{f("montant", "Montant", "", true)}
          <label className="block"><span className="label">Monnaie</span><select className="field" value={d.currency} onChange={(e) => up({ currency: e.target.value })}>{MONEYS.filter((m) => !["USD", "CNY", "AED"].includes(m.code)).map((m) => <option key={m.code} value={m.code}>{m.flag} {m.code}</option>)}</select></label>
        </div>
        {f("motif", "Motif (facultatif)", "Prêt, achat de marchandise…")}
        {f("echeance", "À rembourser avant le", "31/03/2027")}
        <label className="block"><span className="label">Modalités (facultatif)</span><textarea className="field h-14" value={d.modalites} onChange={(e) => up({ modalites: e.target.value })} placeholder="Ex. en 3 versements mensuels" /></label>
        {f("temoin", "Témoin (facultatif)")}
        <div className="grid grid-cols-2 gap-3">{f("lieu", "Fait à", "Conakry")}{f("date", "Le", "04/12/2026")}</div>
      </div>
      <div>
        <A4Preview sign="reconnaissance-dette"><Paper d={d} /></A4Preview>
        <DocActions name={`reconnaissance-dette-${(d.debiteur || "doc").replace(/\s+/g, "-")}`} />
        <p className="mt-2 text-xs text-muted">Document utile entre particuliers. Pour un montant important, une signature légalisée est recommandée.</p>
      </div>
    </div>
  );
}
