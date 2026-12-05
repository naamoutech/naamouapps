"use client";
import { useEffect, useState } from "react";
import A4Preview from "@/components/A4Preview";
import DocActions from "@/components/DocActions";
import { load, save } from "@/lib/storage";
import { MONEYS, moneyLabel } from "@/lib/africa";

type Kind = "travail" | "prestation";
interface Data { kind: Kind; aName: string; aInfo: string; bName: string; bInfo: string; objet: string; debut: string; duree: string; remu: string; periodicite: string; currency: string; lieuTravail: string; clauses: string; lieu: string; date: string }
const DEF: Data = { kind: "travail", aName: "", aInfo: "", bName: "", bInfo: "", objet: "", debut: "", duree: "", remu: "", periodicite: "par mois", currency: "GNF", lieuTravail: "", clauses: "", lieu: "", date: "" };
const DEFAULT_CLAUSES: Record<Kind, string> = {
  travail: "• Le salarié s'engage à exercer ses fonctions avec diligence et à respecter le règlement intérieur.\n• L'employeur s'engage à verser la rémunération convenue et à déclarer le salarié selon la loi.\n• Toute rupture respecte le préavis prévu par la législation en vigueur.",
  prestation: "• Le prestataire réalise la mission décrite ci-dessus de façon indépendante.\n• Le paiement est effectué selon les modalités convenues après exécution.\n• Chaque partie peut mettre fin au contrat en respectant un préavis raisonnable.",
};

function Paper({ d }: { d: Data }) {
  const cur = moneyLabel(d.currency); const t = d.kind === "travail";
  const title = t ? "CONTRAT DE TRAVAIL" : "CONTRAT DE PRESTATION DE SERVICE";
  const aRole = t ? "L'employeur" : "Le client", bRole = t ? "Le salarié" : "Le prestataire";
  return (
    <div style={{ padding: "18mm", fontFamily: "Arial, Helvetica, sans-serif", fontSize: "10.5pt", color: "#1c1917", minHeight: "297mm", lineHeight: 1.7 }}>
      <div style={{ textAlign: "center", borderBottom: "2px solid #0a4aa3", paddingBottom: "4mm" }}><div style={{ fontSize: "17pt", fontWeight: 300 }}>{title}</div></div>
      <p style={{ marginTop: "7mm" }}><b>Entre les soussignés :</b></p>
      <p><b>{d.aName || "…"}</b>{d.aInfo ? ` — ${d.aInfo}` : ""}, ci-après « {aRole.toLowerCase()} »,</p>
      <p>et <b>{d.bName || "…"}</b>{d.bInfo ? ` — ${d.bInfo}` : ""}, ci-après « {bRole.toLowerCase()} »,</p>
      <p style={{ marginTop: "4mm" }}>il a été convenu ce qui suit :</p>
      <p><b>Article 1 — Objet.</b> {t ? "Le salarié est engagé au poste de" : "La mission confiée est"} <b>{d.objet || "…"}</b>.</p>
      <p><b>Article 2 — Durée.</b> {t ? "Contrat prenant effet le" : "Prestation débutant le"} <b>{d.debut || "…"}</b>{d.duree ? `, pour une durée de ${d.duree}` : ""}.</p>
      <p><b>Article 3 — Rémunération.</b> <b>{d.remu || "…"} {d.remu ? cur : ""}</b> {d.periodicite}.</p>
      {d.lieuTravail && <p><b>Article 4 — Lieu.</b> {d.lieuTravail}.</p>}
      <p><b>Article {d.lieuTravail ? 5 : 4} — Engagements.</b></p>
      <div style={{ whiteSpace: "pre-wrap" }}>{d.clauses || DEFAULT_CLAUSES[d.kind]}</div>
      <p style={{ marginTop: "6mm" }}>Fait à {d.lieu || "…"}, le {d.date || "…"}, en deux exemplaires.</p>
      <div style={{ marginTop: "16mm", display: "flex", justifyContent: "space-between", fontSize: "10pt" }}>
        <div>{aRole}<br /><br />_____________________</div>
        <div style={{ textAlign: "right" }}>{bRole}<br /><br />_____________________</div>
      </div>
    </div>
  );
}

export default function SimpleContract() {
  const [d, setD] = useState<Data>(DEF);
  useEffect(() => { setD({ ...DEF, ...load<Partial<Data>>("contrat-simple", {}) }); }, []);
  const up = (p: Partial<Data>) => { const n = { ...d, ...p }; setD(n); save("contrat-simple", n); };
  const t = d.kind === "travail";
  const f = (k: keyof Data, label: string, ph = "", numeric = false) => <label className="block"><span className="label">{label}</span><input className="field" inputMode={numeric ? "numeric" : undefined} value={d[k] as string} onChange={(e) => up({ [k]: e.target.value } as Partial<Data>)} placeholder={ph} /></label>;
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,360px)_minmax(0,1fr)]">
      <div className="space-y-3">
        <div><p className="label">Type de contrat</p>
          <div className="grid grid-cols-2 gap-2">
            {([["travail", "Travail"], ["prestation", "Prestation"]] as const).map(([k, l]) => (
              <button key={k} onClick={() => up({ kind: k })} className={`rounded-lg border px-3 py-2 text-sm ${d.kind === k ? "border-brand bg-brand-soft font-semibold text-brand-dark" : "border-line bg-white"}`}>{l}</button>
            ))}
          </div>
        </div>
        {f("aName", t ? "Employeur" : "Client")}
        <label className="block"><span className="label">Coordonnées {t ? "employeur" : "client"}</span><textarea className="field h-14" value={d.aInfo} onChange={(e) => up({ aInfo: e.target.value })} placeholder="Adresse, NIF / CNI…" /></label>
        {f("bName", t ? "Salarié" : "Prestataire")}
        <label className="block"><span className="label">Coordonnées {t ? "salarié" : "prestataire"}</span><textarea className="field h-14" value={d.bInfo} onChange={(e) => up({ bInfo: e.target.value })} placeholder="Adresse, CNI…" /></label>
        {f("objet", t ? "Poste / fonction" : "Mission", t ? "Ex. Vendeur" : "Ex. Peinture d'un local")}
        <div className="grid grid-cols-2 gap-3">{f("debut", "Date de début", "01/01/2027")}{f("duree", "Durée (facultatif)", t ? "CDI, 6 mois…" : "2 semaines…")}</div>
        <div className="grid grid-cols-3 gap-2">
          {f("remu", "Rémunération", "", true)}
          <label className="block"><span className="label">Monnaie</span><select className="field" value={d.currency} onChange={(e) => up({ currency: e.target.value })}>{MONEYS.filter((m) => !["USD", "CNY", "AED"].includes(m.code)).map((m) => <option key={m.code} value={m.code}>{m.code}</option>)}</select></label>
          {f("periodicite", "Périodicité", "par mois")}
        </div>
        {t && f("lieuTravail", "Lieu de travail")}
        <label className="block"><span className="label">Engagements / clauses</span><textarea className="field h-28" value={d.clauses} onChange={(e) => up({ clauses: e.target.value })} placeholder={DEFAULT_CLAUSES[d.kind]} /></label>
        <div className="grid grid-cols-2 gap-3">{f("lieu", "Fait à", "Conakry")}{f("date", "Le", "04/12/2026")}</div>
      </div>
      <div>
        <A4Preview sign="contrat-simple"><Paper d={d} /></A4Preview>
        <DocActions name={`contrat-${(d.bName || "simple").replace(/\s+/g, "-")}`} />
        <p className="mt-2 text-xs text-muted">Modèle de base. Pour un cas particulier, faites vérifier les clauses selon le droit du travail de votre pays.</p>
      </div>
    </div>
  );
}
