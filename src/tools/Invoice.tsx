"use client";
import { useEffect, useMemo, useState } from "react";
import A4Preview from "@/components/A4Preview";
import DocActions from "@/components/DocActions";
import { enLettres, num } from "@/lib/format";
import { load, save } from "@/lib/storage";
import { MONEYS, PAY_MODES, moneyLabel } from "@/lib/africa";
import { ProGate } from "@/components/ProGate";
import { usePlan, isPremium } from "@/lib/plan";

type Kind = "FACTURE" | "DEVIS" | "PROFORMA" | "REÇU" | "BON DE LIVRAISON";
const KINDS: { id: Kind; label: string; prefix: string }[] = [
  { id: "FACTURE", label: "Facture", prefix: "FAC" },
  { id: "DEVIS", label: "Devis", prefix: "DEV" },
  { id: "PROFORMA", label: "Proforma", prefix: "PRO" },
  { id: "REÇU", label: "Reçu", prefix: "REC" },
  { id: "BON DE LIVRAISON", label: "Bon de livraison", prefix: "BL" },
];
interface Line { label: string; qty: string; price: string }
interface Party { name: string; address: string; phone: string; email: string; nif: string }
interface DocData {
  id: string; kind: Kind; number: string; date: string; due: string; currency: string;
  client: Party; lines: Line[]; vat: string; discount: string; paid: string; payMode: string;
  reason: string; note: string; status: "brouillon" | "envoyé" | "payé";
}
interface Settings { seller: Party; logo: string; stamp: string; color: string; counters: Record<string, number>; template?: "epure" | "classique"; payTo?: string; account?: string; terms?: string; headerText?: string; footerText?: string }

const CURR: Record<string, string> = Object.fromEntries(MONEYS.map((m) => [m.code, m.words]));
const COLORS = ["#0a4aa3", "#1e3a8a", "#111827", "#7c2d12", "#6d28d9", "#be123c"];
const EMPTY_PARTY: Party = { name: "", address: "", phone: "", email: "", nif: "" };
const today = () => new Date().toISOString().slice(0, 10);
const plus = (n: number) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
const uid = () => Math.random().toString(36).slice(2, 10);
const fmt = (v: number) => new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 2 }).format(v);
const frDate = (s: string) => (s ? s.split("-").reverse().join("/") : "");
const words = (n: number, cur: string) => {
  const ent = Math.floor(n), w = enLettres(ent);
  const dec = Math.round((n - ent) * 100);
  return `${w}${/(million|milliard)s?$/.test(w) ? " de" : ""} ${CURR[cur] || cur}${dec ? ` et ${enLettres(dec)} centimes` : ""}`;
};

const newDoc = (kind: Kind, number: string): DocData => ({
  id: uid(), kind, number, date: today(), due: kind === "DEVIS" || kind === "PROFORMA" ? plus(30) : "", currency: load<string>("facture-devise", kind === "DEVIS" ? "GNF" : "GNF"),
  client: { ...EMPTY_PARTY }, lines: [{ label: "", qty: "1", price: "" }], vat: "0", discount: "0", paid: "", payMode: "Espèces",
  reason: "", note: kind === "DEVIS" || kind === "PROFORMA" ? "Offre valable jusqu'à la date indiquée." : "Merci de votre confiance", status: "brouillon",
});

function Paper({ d, s }: { d: DocData; s: Settings }) {
  const c = s.color;
  const sub = d.lines.reduce((a, l) => a + num(l.qty) * num(l.price), 0);
  const disc = sub * num(d.discount) / 100, ht = sub - disc, tax = ht * num(d.vat) / 100, total = ht + tax;
  const paid = num(d.paid), rest = Math.max(0, total - paid);
  const isReceipt = d.kind === "REÇU", isBL = d.kind === "BON DE LIVRAISON";
  const cell: React.CSSProperties = { padding: "2.2mm 3mm", borderBottom: "1px solid #e7e5e4" };
  const seller = s.seller;

  return (
    <div style={{ padding: "16mm 16mm 14mm", fontFamily: "Arial, Helvetica, sans-serif", fontSize: "10pt", color: "#1c1917", lineHeight: 1.45, minHeight: "297mm", display: "flex", flexDirection: "column" }}>
      {s.headerText && <div style={{ textAlign: "center", fontSize: "8.5pt", color: "#78716c", borderBottom: "1px solid #e7e5e4", paddingBottom: "2.5mm", marginBottom: "4mm", whiteSpace: "pre-wrap" }}>{s.headerText}</div>}
      <div style={{ display: "flex", justifyContent: "space-between", gap: "8mm", alignItems: "flex-start" }}>
        <div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {s.logo && <img src={s.logo} alt="" style={{ maxHeight: "22mm", maxWidth: "50mm", marginBottom: "3mm" }} />}
          <div style={{ fontWeight: 700, fontSize: "13pt" }}>{seller.name || "Votre entreprise"}</div>
          {[seller.address, seller.phone, seller.email, seller.nif && `NIF / RCCM : ${seller.nif}`].filter(Boolean).map((l, i) => <div key={i} style={{ color: "#57534e" }}>{l}</div>)}
        </div>
        <div style={{ textAlign: "right" }}>
          <div style={{ fontSize: isBL ? "17pt" : "22pt", fontWeight: 800, color: c, letterSpacing: "0.02em" }}>{d.kind}</div>
          <div style={{ marginTop: "1mm" }}>N° <b>{d.number}</b></div>
          <div>Date : {frDate(d.date)}</div>
          {d.due && !isReceipt && !isBL && <div>{d.kind === "FACTURE" ? "Échéance" : "Valable jusqu'au"} : {frDate(d.due)}</div>}
        </div>
      </div>

      {isReceipt ? (
        <div style={{ marginTop: "12mm", border: `1.5px solid ${c}`, borderRadius: "3mm", padding: "8mm", fontSize: "11.5pt", lineHeight: 2 }}>
          <div>Reçu de : <b>{d.client.name || "…………"}</b></div>
          <div>La somme de : <b>{fmt(paid || total)} {moneyLabel(d.currency)}</b></div>
          <div style={{ fontStyle: "italic" }}>({words(paid || total, d.currency)})</div>
          <div>Pour : <b>{d.reason || d.lines.filter((l) => l.label).map((l) => l.label).join(", ") || "…………"}</b></div>
          <div>Mode de paiement : <b>{d.payMode}</b></div>
          {paid > 0 && total > paid && <div>Montant total dû : {fmt(total)} {moneyLabel(d.currency)} — <b style={{ color: "#b91c1c" }}>Reste à payer : {fmt(rest)} {moneyLabel(d.currency)}</b></div>}
        </div>
      ) : (
        <>
          <div style={{ marginTop: "9mm", marginLeft: "auto", width: "48%", background: "#fafaf9", borderLeft: `3px solid ${c}`, padding: "3mm 4mm" }}>
            <div style={{ fontSize: "8.5pt", color: "#57534e", textTransform: "uppercase", letterSpacing: "0.08em" }}>{isBL ? "Livré à" : "Client"}</div>
            <div style={{ fontWeight: 700 }}>{d.client.name || "Nom du client"}</div>
            {[d.client.address, d.client.phone, d.client.email, d.client.nif && `NIF : ${d.client.nif}`].filter(Boolean).map((l, i) => <div key={i}>{l}</div>)}
          </div>

          <table style={{ width: "100%", borderCollapse: "collapse", marginTop: "8mm" }}>
            <thead>
              <tr style={{ background: c, color: "#fff", textAlign: "left" }}>
                <th style={{ ...cell, width: "8mm" }}>#</th><th style={cell}>Désignation</th>
                <th style={{ ...cell, textAlign: "right", width: "18mm" }}>Qté</th>
                {!isBL && <><th style={{ ...cell, textAlign: "right", width: "32mm" }}>Prix unitaire</th><th style={{ ...cell, textAlign: "right", width: "34mm" }}>Montant</th></>}
              </tr>
            </thead>
            <tbody>
              {d.lines.filter((l) => l.label || num(l.price)).map((l, i) => (
                <tr key={i} style={{ background: i % 2 ? "#fafaf9" : "#fff" }}>
                  <td style={{ ...cell, color: "#78716c" }}>{i + 1}</td><td style={cell}>{l.label}</td>
                  <td style={{ ...cell, textAlign: "right" }}>{fmt(num(l.qty))}</td>
                  {!isBL && <><td style={{ ...cell, textAlign: "right" }}>{fmt(num(l.price))}</td><td style={{ ...cell, textAlign: "right", fontWeight: 600 }}>{fmt(num(l.qty) * num(l.price))}</td></>}
                </tr>
              ))}
            </tbody>
          </table>

          {!isBL && (
            <div style={{ marginTop: "5mm", marginLeft: "auto", width: "48%" }}>
              {(num(d.discount) > 0 || num(d.vat) > 0) && <Row l="Sous-total" v={`${fmt(sub)} ${moneyLabel(d.currency)}`} />}
              {num(d.discount) > 0 && <Row l={`Remise ${fmt(num(d.discount))} %`} v={`− ${fmt(disc)} ${moneyLabel(d.currency)}`} />}
              {num(d.vat) > 0 && <><Row l="Total HT" v={`${fmt(ht)} ${moneyLabel(d.currency)}`} /><Row l={`TVA ${fmt(num(d.vat))} %`} v={`${fmt(tax)} ${moneyLabel(d.currency)}`} /></>}
              <div style={{ display: "flex", justifyContent: "space-between", background: c, color: "#fff", padding: "2.5mm 3mm", marginTop: "1.5mm", fontWeight: 800, fontSize: "12pt" }}>
                <span>{num(d.vat) > 0 ? "TOTAL TTC" : "TOTAL"}</span><span>{fmt(total)} {moneyLabel(d.currency)}</span>
              </div>
              {paid > 0 && <><Row l="Déjà payé" v={`${fmt(paid)} ${moneyLabel(d.currency)}`} /><Row l="Reste à payer" v={`${fmt(rest)} ${moneyLabel(d.currency)}`} strong /></>}
            </div>
          )}
          {!isBL && total > 0 && (
            <p style={{ marginTop: "6mm" }}>
              {d.kind === "DEVIS" ? "Arrêté le présent devis" : `Arrêtée la présente ${d.kind.toLowerCase()}`} à la somme de : <b>{words(total, d.currency)}</b>.
            </p>
          )}
          {d.kind === "FACTURE" && <p style={{ marginTop: "2mm", color: "#57534e" }}>Mode de paiement : {d.payMode}</p>}
        </>
      )}

      {d.note && <p style={{ marginTop: "6mm", color: "#57534e" }}>{d.note}</p>}

      <div style={{ display: "flex", justifyContent: isBL ? "space-between" : "flex-end", marginTop: "12mm", gap: "10mm" }}>
        {isBL && <div style={{ textAlign: "center", width: "60mm" }}><b>Reçu par (client)</b><div style={{ fontSize: "8.5pt", color: "#78716c" }}>Nom, date et signature</div></div>}
        <div style={{ textAlign: "center", width: "60mm" }}>
          <b>{isBL ? "Livré par" : "Signature et cachet"}</b>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {s.stamp && <img src={s.stamp} alt="" style={{ maxHeight: "28mm", maxWidth: "55mm", display: "block", margin: "2mm auto 0" }} />}
        </div>
      </div>

      <div style={{ marginTop: "auto", paddingTop: "8mm", borderTop: "1px solid #e7e5e4", fontSize: "8pt", color: "#a8a29e", textAlign: "center" }}>
        {s.footerText ? <div style={{ whiteSpace: "pre-wrap", marginBottom: "1.5mm" }}>{s.footerText}</div> : null}
        {seller.name}{seller.phone ? ` · ${seller.phone}` : ""}{seller.email ? ` · ${seller.email}` : ""}
      </div>
    </div>
  );
}

// Modèle « Épuré » : grand titre fin, pastilles numéro/date, tableau à en-tête noir, pied de page paiement
function PaperEpure({ d, s }: { d: DocData; s: Settings }) {
  const sub = d.lines.reduce((a, l) => a + num(l.qty) * num(l.price), 0);
  const disc = sub * num(d.discount) / 100, ht = sub - disc, tax = ht * num(d.vat) / 100, total = ht + tax;
  const paid = num(d.paid), rest = Math.max(0, total - paid);
  const isReceipt = d.kind === "REÇU", isBL = d.kind === "BON DE LIVRAISON";
  const ink = "#111111", line = "#1a1a1a", seller = s.seller;
  const th: React.CSSProperties = { padding: "3mm 2mm", fontWeight: 600, fontSize: "9.5pt", letterSpacing: "0.02em", textAlign: "center" };
  const td: React.CSSProperties = { padding: "2.6mm 2mm", border: `1px solid ${line}`, textAlign: "center", fontSize: "9.5pt" };
  const pill: React.CSSProperties = { border: `1px solid ${ink}`, borderRadius: "999px", padding: "1.4mm 5mm", fontSize: "10pt" };
  const title = d.kind === "BON DE LIVRAISON" ? "BON DE LIVRAISON" : d.kind;
  return (
    <div style={{ background: "#f5f3ee", padding: "16mm 16mm 12mm", fontFamily: "'Helvetica Neue', Arial, sans-serif", color: ink, minHeight: "297mm", display: "flex", flexDirection: "column", fontSize: "10pt", lineHeight: 1.5 }}>
      {s.headerText && <div style={{ textAlign: "center", fontSize: "8.5pt", letterSpacing: "0.02em", borderBottom: `1px solid ${ink}`, paddingBottom: "2.5mm", marginBottom: "5mm", whiteSpace: "pre-wrap" }}>{s.headerText}</div>}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
        <div>
          <div style={{ fontSize: title.length > 10 ? "36pt" : "50pt", fontWeight: 300, letterSpacing: "-0.01em", lineHeight: 1 }}>{title}</div>
          <div style={{ display: "flex", gap: "3mm", marginTop: "5mm" }}>
            <span style={pill}>{d.kind === "FACTURE" ? "Facture" : d.kind === "REÇU" ? "Reçu" : d.kind === "DEVIS" ? "Devis" : d.kind === "PROFORMA" ? "Proforma" : "BL"} n°{d.number}</span>
            <span style={pill}>{frDate(d.date)}</span>
          </div>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {s.logo ? <img src={s.logo} alt="" style={{ maxHeight: "26mm", maxWidth: "45mm" }} /> : (
          <svg viewBox="0 0 100 100" style={{ width: "22mm", height: "22mm" }}><path d={Array.from({ length: 32 }, (_, i) => { const a = (i / 32) * Math.PI * 2, r = i % 2 ? 40 : 48; return `${i ? "L" : "M"}${50 + r * Math.cos(a)} ${50 + r * Math.sin(a)}`; }).join("") + "Z"} fill="none" stroke={ink} strokeWidth="1.5" /></svg>
        )}
      </div>
      <div style={{ borderTop: `1px solid ${ink}`, margin: "7mm 0 6mm" }} />

      <div style={{ display: "flex", justifyContent: "space-between", gap: "10mm" }}>
        <div>
          <div style={{ fontWeight: 700, textTransform: "uppercase", marginBottom: "2mm" }}>{seller.name || "Votre entreprise"}</div>
          {[seller.phone, seller.email, seller.address, seller.nif && `NIF : ${seller.nif}`].filter(Boolean).map((l, i) => <div key={i}>{l}</div>)}
        </div>
        <div style={{ textAlign: "right" }}>
          <div style={{ fontWeight: 700, textTransform: "uppercase", marginBottom: "2mm" }}>{isBL ? "Livré à" : isReceipt ? "Reçu de" : "À l'attention de"}</div>
          <div style={{ fontWeight: 700 }}>{d.client.name || "Nom du client"}</div>
          {[d.client.phone, d.client.address, d.client.nif && `NIF : ${d.client.nif}`].filter(Boolean).map((l, i) => <div key={i}>{l}</div>)}
        </div>
      </div>

      {isReceipt ? (
        <div style={{ marginTop: "12mm", border: `1px solid ${line}`, padding: "8mm", fontSize: "11pt", lineHeight: 2, background: "#fff" }}>
          <div>La somme de : <b>{fmt(paid || total)} {moneyLabel(d.currency)}</b></div>
          <div style={{ fontStyle: "italic" }}>({words(paid || total, d.currency)})</div>
          <div>Pour : <b>{d.reason || d.lines.filter((l) => l.label).map((l) => l.label).join(", ") || "…………"}</b></div>
          <div>Mode de paiement : <b>{d.payMode}</b></div>
          {paid > 0 && total > paid && <div>Reste à payer : <b>{fmt(rest)} {moneyLabel(d.currency)}</b></div>}
        </div>
      ) : (
        <>
          <table style={{ width: "100%", borderCollapse: "collapse", marginTop: "10mm", background: "#fff" }}>
            <thead><tr style={{ background: ink, color: "#fff" }}>
              <th style={{ ...th, width: isBL ? "75%" : "40%" }}>DESCRIPTION</th>
              {!isBL && <th style={th}>PRIX</th>}<th style={th}>QUANTITÉ</th>{!isBL && <th style={th}>TOTAL</th>}
            </tr></thead>
            <tbody>
              {d.lines.filter((l) => l.label || num(l.price)).map((l, i) => (
                <tr key={i}>
                  <td style={td}>{l.label}</td>
                  {!isBL && <td style={td}>{fmt(num(l.price))} {moneyLabel(d.currency)}</td>}
                  <td style={td}>{String(num(l.qty)).padStart(2, "0")}</td>
                  {!isBL && <td style={td}>{fmt(num(l.qty) * num(l.price))} {moneyLabel(d.currency)}</td>}
                </tr>
              ))}
            </tbody>
          </table>
          {!isBL && (
            <div style={{ marginTop: "6mm" }}>
              <div style={{ marginLeft: "auto", width: "62mm", fontWeight: 700, fontSize: "11pt" }}>
                <div style={{ display: "flex", justifyContent: "space-between", padding: "1mm 0" }}><span>Sous total :</span><span>{fmt(sub)} {moneyLabel(d.currency)}</span></div>
                {num(d.discount) > 0 && <div style={{ display: "flex", justifyContent: "space-between", padding: "1mm 0" }}><span>Remise ({fmt(num(d.discount))}%) :</span><span>− {fmt(disc)} {moneyLabel(d.currency)}</span></div>}
                {num(d.vat) > 0 && <div style={{ display: "flex", justifyContent: "space-between", padding: "1mm 0" }}><span>TVA ({fmt(num(d.vat))}%) :</span><span>{fmt(tax)} {moneyLabel(d.currency)}</span></div>}
              </div>
              <div style={{ display: "flex", justifyContent: "flex-end", gap: "14mm", background: ink, color: "#fff", padding: "2.6mm 6mm", marginTop: "3mm", fontWeight: 700, fontSize: "12pt" }}>
                <span>TOTAL :</span><span>{fmt(total)} {moneyLabel(d.currency)}</span>
              </div>
              {paid > 0 && (
                <div style={{ marginLeft: "auto", width: "62mm", marginTop: "2mm", fontSize: "10pt" }}>
                  <div style={{ display: "flex", justifyContent: "space-between" }}><span>Déjà payé :</span><span>{fmt(paid)} {moneyLabel(d.currency)}</span></div>
                  <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 700 }}><span>Reste à payer :</span><span>{fmt(rest)} {moneyLabel(d.currency)}</span></div>
                </div>
              )}
              <p style={{ marginTop: "4mm", fontSize: "9.5pt" }}>Arrêté{d.kind === "DEVIS" ? "" : "e"} à la somme de : <b>{words(total, d.currency)}</b>.</p>
            </div>
          )}
        </>
      )}

      <div style={{ marginTop: "auto" }}>
        <div style={{ borderTop: `1px solid ${ink}`, margin: "8mm 0 4mm" }} />
        <div style={{ display: "flex", justifyContent: "space-between", gap: "10mm", fontSize: "9.5pt" }}>
          <div>
            <div style={{ fontWeight: 700 }}>Paiement à l&apos;ordre de {s.payTo || seller.name || "…………"}</div>
            <div>{s.account ? s.account : `Mode de paiement : ${d.payMode}`}</div>
          </div>
          <div style={{ textAlign: "right" }}>
            <div style={{ fontWeight: 700 }}>{isBL ? "Signatures" : "Conditions de paiement"}</div>
            <div>{isBL ? "Livré par / Reçu par" : (d.kind === "DEVIS" || d.kind === "PROFORMA") && d.due ? `Valable jusqu'au ${frDate(d.due)}` : d.due ? `À régler avant le ${frDate(d.due)}` : s.terms || "Paiement à réception"}</div>
          </div>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {s.stamp && <img src={s.stamp} alt="" style={{ maxHeight: "24mm", display: "block", margin: "4mm 0 0 auto" }} />}
        <div style={{ borderTop: `1px solid ${ink}`, margin: "4mm 0 3mm" }} />
        <div style={{ textAlign: "center", fontSize: "10pt", letterSpacing: "0.04em" }}>{(d.note || "Merci de votre confiance").toUpperCase()}</div>
        {s.footerText && <div style={{ textAlign: "center", fontSize: "8pt", color: "#555", marginTop: "3mm", whiteSpace: "pre-wrap" }}>{s.footerText}</div>}
      </div>
    </div>
  );
}

const Row = ({ l, v, strong }: { l: string; v: string; strong?: boolean }) => (
  <div style={{ display: "flex", justifyContent: "space-between", padding: "1.5mm 3mm", borderBottom: "1px solid #f5f5f4", fontWeight: strong ? 700 : 400, color: strong ? "#b91c1c" : undefined }}><span>{l}</span><span>{v}</span></div>
);

export default function Invoice() {
  const [s, setS] = useState<Settings>({ seller: { ...EMPTY_PARTY }, logo: "", stamp: "", color: COLORS[0], counters: {} });
  const [d, setD] = useState<DocData>(newDoc("FACTURE", ""));
  const [history, setHistory] = useState<DocData[]>([]);
  const [clients, setClients] = useState<Party[]>([]);
  const [tab, setTab] = useState<"doc" | "entreprise" | "historique">("doc");
  const premium = isPremium(usePlan());
  // Gratuit : un seul format, sans logo, sans en-tête/pied, sans couleur, même si d'anciennes valeurs sont stockées.
  const es: Settings = premium ? s : { ...s, logo: "", stamp: "", headerText: "", footerText: "", template: "epure", color: COLORS[0] };

  const nextNumber = (kind: Kind, counters: Record<string, number>) => {
    const k = KINDS.find((x) => x.id === kind)!;
    return `${k.prefix}-${new Date().getFullYear()}-${String((counters[k.prefix] || 0) + 1).padStart(3, "0")}`;
  };
  useEffect(() => {
    const st = load<Settings>("facturation", { seller: { ...EMPTY_PARTY }, logo: "", stamp: "", color: COLORS[0], counters: {} });
    // reprise de l'ancien outil
    const old = load<Party | null>("vendeur", null);
    if (old && !st.seller.name) st.seller = { ...EMPTY_PARTY, ...old };
    setS(st); setHistory(load("factures", [])); setClients(load("clients", []));
    setD(newDoc("FACTURE", nextNumber("FACTURE", st.counters)));
  }, []);

  const upS = (p: Partial<Settings>) => { const n = { ...s, ...p }; setS(n); save("facturation", n); };
  const upSeller = (k: keyof Party, v: string) => upS({ seller: { ...s.seller, [k]: v } });
  const up = (p: Partial<DocData>) => setD({ ...d, ...p });
  const setL = (i: number, k: keyof Line, v: string) => up({ lines: d.lines.map((l, j) => (j === i ? { ...l, [k]: v } : l)) });
  const image = (f: File | undefined, key: "logo" | "stamp") => {
    if (!f) return;
    const r = new FileReader();
    r.onload = () => {
      const img = new Image();
      img.onload = () => {
        const c = document.createElement("canvas"), k = Math.min(1, 600 / Math.max(img.width, img.height));
        c.width = img.width * k; c.height = img.height * k;
        c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
        upS({ [key]: c.toDataURL("image/png") } as Partial<Settings>);
      };
      img.src = r.result as string;
    };
    r.readAsDataURL(f);
  };
  const changeKind = (kind: Kind) => {
    const fresh = !history.some((h) => h.id === d.id);
    // Devis : monnaie par défaut GNF (sauf préférence enregistrée)
    const cur = fresh ? load<string>("facture-devise", kind === "DEVIS" ? "GNF" : "GNF") : d.currency;
    up({ kind, currency: cur, number: fresh ? nextNumber(kind, s.counters) : d.number, due: kind === "DEVIS" || kind === "PROFORMA" ? d.due || plus(30) : kind === "FACTURE" ? d.due : "" });
  };

  const total = useMemo(() => {
    const sub = d.lines.reduce((a, l) => a + num(l.qty) * num(l.price), 0), ht = sub * (1 - num(d.discount) / 100);
    return ht * (1 + num(d.vat) / 100);
  }, [d]);

  const saveDoc = () => {
    const exists = history.some((h) => h.id === d.id);
    const h = exists ? history.map((x) => (x.id === d.id ? d : x)) : [d, ...history];
    setHistory(h); save("factures", h);
    if (!exists) {
      const prefix = KINDS.find((k) => k.id === d.kind)!.prefix;
      const n = parseInt(d.number.split("-").pop() || "0", 10);
      upS({ counters: { ...s.counters, [prefix]: Math.max(s.counters[prefix] || 0, n) } });
    }
    if (d.client.name && !clients.some((c) => c.name === d.client.name)) { const c = [d.client, ...clients]; setClients(c); save("clients", c); }
  };
  const fresh = (kind: Kind = d.kind) => setD(newDoc(kind, nextNumber(kind, s.counters)));
  const convert = (h: DocData, kind: Kind) => {
    const hTotal = h.lines.reduce((a, l) => a + num(l.qty) * num(l.price), 0) * (1 - num(h.discount) / 100) * (1 + num(h.vat) / 100);
    const label = KINDS.find((k) => k.id === h.kind)!.label.toLowerCase();
    setD({ ...h, id: uid(), kind, number: nextNumber(kind, s.counters), date: today(), status: "brouillon",
      paid: kind === "REÇU" ? String(num(h.paid) || hTotal) : kind === "FACTURE" ? "" : h.paid,
      reason: kind === "REÇU" ? `${num(h.paid) && num(h.paid) < hTotal ? "Acompte sur" : "Règlement de"} la ${label} ${h.number}` : h.reason,
      due: kind === "FACTURE" ? "" : h.due });
    setTab("doc");
  };

  return (
    <div className="grid gap-8 xl:grid-cols-[440px_1fr]">
      <div className="space-y-5">
        <div className="grid grid-cols-3 gap-1 rounded-lg bg-paper p-1">
          {([["doc", "Document"], ["entreprise", "Mon entreprise"], ["historique", `Historique (${history.length})`]] as const).map(([k, n]) => (
            <button key={k} onClick={() => setTab(k)} className={`rounded-md py-2 text-sm font-semibold ${tab === k ? "bg-white text-brand shadow-sm" : "text-muted"}`}>{n}</button>
          ))}
        </div>

        {tab === "doc" && (
          <>
            <div className="flex flex-wrap gap-1.5">
              {KINDS.map((k) => (
                <button key={k.id} onClick={() => changeKind(k.id)} className={`rounded-full border px-3 py-1.5 text-sm font-medium ${d.kind === k.id ? "border-brand bg-brand text-white" : "border-line bg-white"}`}>{k.label}</button>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              <label className="col-span-2 sm:col-span-1"><span className="label">Numéro</span><input className="field" value={d.number} onChange={(e) => up({ number: e.target.value })} /></label>
              <label><span className="label">Date</span><input className="field" type="date" value={d.date} onChange={(e) => up({ date: e.target.value })} /></label>
              <label><span className="label">Monnaie</span><select className="field" value={d.currency} onChange={(e) => { save("facture-devise", e.target.value); up({ currency: e.target.value }); }}>{MONEYS.map((m) => <option key={m.code} value={m.code}>{m.flag} {m.code}</option>)}</select></label>
              {(d.kind === "FACTURE" || d.kind === "DEVIS" || d.kind === "PROFORMA") && (
                <label className="col-span-2 sm:col-span-3"><span className="label">{d.kind === "FACTURE" ? "Échéance de paiement (facultatif)" : "Valable jusqu'au"}</span><input className="field" type="date" value={d.due} onChange={(e) => up({ due: e.target.value })} /></label>
              )}
            </div>

            <fieldset className="space-y-2 rounded-lg border border-line p-3">
              <legend className="px-1 font-semibold">Client</legend>
              {clients.length > 0 && (
                <select className="field text-sm" value="" onChange={(e) => { const c = clients.find((x) => x.name === e.target.value); if (c) up({ client: { ...c } }); }}>
                  <option value="">Choisir un client enregistré…</option>{clients.map((c) => <option key={c.name}>{c.name}</option>)}
                </select>
              )}
              <input className="field" placeholder="Nom du client" value={d.client.name} onChange={(e) => up({ client: { ...d.client, name: e.target.value } })} />
              <input className="field" placeholder="Adresse" value={d.client.address} onChange={(e) => up({ client: { ...d.client, address: e.target.value } })} />
              <div className="grid grid-cols-2 gap-2">
                <input className="field" placeholder="Téléphone" value={d.client.phone} onChange={(e) => up({ client: { ...d.client, phone: e.target.value } })} />
                <input className="field" placeholder="NIF (facultatif)" value={d.client.nif} onChange={(e) => up({ client: { ...d.client, nif: e.target.value } })} />
              </div>
            </fieldset>

            {d.kind === "REÇU" && (
              <label className="block"><span className="label">Motif du paiement</span><input className="field" value={d.reason} onChange={(e) => up({ reason: e.target.value })} placeholder="Règlement de la facture FAC-2026-004" /></label>
            )}

            <div className="space-y-2">
              <p className="label">{d.kind === "REÇU" ? "Articles (facultatif si le montant est saisi plus bas)" : "Articles / prestations"}</p>
              {d.lines.map((l, i) => (
                <div key={i} className="grid grid-cols-[1fr_64px_100px_24px] gap-1.5">
                  <input className="field text-sm" placeholder="Désignation" value={l.label} onChange={(e) => setL(i, "label", e.target.value)} />
                  <input className="field text-sm" inputMode="decimal" placeholder="Qté" value={l.qty} onChange={(e) => setL(i, "qty", e.target.value)} />
                  <input className="field text-sm" inputMode="decimal" placeholder={d.kind === "BON DE LIVRAISON" ? "—" : "Prix"} disabled={d.kind === "BON DE LIVRAISON"} value={l.price} onChange={(e) => setL(i, "price", e.target.value)} />
                  <button className="text-muted hover:text-red-600" onClick={() => up({ lines: d.lines.length > 1 ? d.lines.filter((_, j) => j !== i) : d.lines })} aria-label="Supprimer">×</button>
                </div>
              ))}
              <button className="btn-ghost text-sm" onClick={() => up({ lines: [...d.lines, { label: "", qty: "1", price: "" }] })}>+ Ajouter une ligne</button>
            </div>

            {d.kind !== "BON DE LIVRAISON" && (
              <div className="grid grid-cols-2 gap-2">
                <label><span className="label">Remise (%)</span><input className="field" inputMode="decimal" value={d.discount} onChange={(e) => up({ discount: e.target.value })} /></label>
                <label><span className="label">TVA (%) — 0 si non applicable</span><input className="field" inputMode="decimal" value={d.vat} onChange={(e) => up({ vat: e.target.value })} /></label>
                <label><span className="label">{d.kind === "REÇU" ? "Montant reçu" : "Acompte / déjà payé"}</span><input className="field" inputMode="decimal" value={d.paid} onChange={(e) => up({ paid: e.target.value })} placeholder={d.kind === "REÇU" ? fmt(total) : "0"} /></label>
                <label><span className="label">Mode de paiement</span>
                  <select className="field" value={d.payMode} onChange={(e) => up({ payMode: e.target.value })}>
                    {PAY_MODES.map((m) => <option key={m}>{m}</option>)}
                  </select></label>
              </div>
            )}
            <label className="block"><span className="label">Note en bas du document</span><input className="field" value={d.note} onChange={(e) => up({ note: e.target.value })} /></label>

            <div className="flex flex-wrap gap-2 border-t border-line pt-4">
              <button className="btn" onClick={saveDoc}>💾 Enregistrer</button>
              <button className="btn-ghost" onClick={() => fresh()}>+ Nouveau</button>
            </div>
            {!s.seller.name && <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">Renseignez d&apos;abord <button className="font-semibold underline" onClick={() => setTab("entreprise")}>votre entreprise</button> (nom, logo, cachet) : ce sera gardé pour tous vos documents.</p>}
          </>
        )}

        {tab === "entreprise" && (
          <div className="space-y-3">
            {(["name", "address", "phone", "email", "nif"] as (keyof Party)[]).map((k) => (
              <label key={k} className="block"><span className="label">{{ name: "Nom de l'entreprise", address: "Adresse", phone: "Téléphone", email: "E-mail", nif: "NIF / RCCM" }[k]}</span>
                <input className="field" value={s.seller[k]} onChange={(e) => upSeller(k, e.target.value)} /></label>
            ))}
            <ProGate label="Logo et modèles : offres Pro / Entreprise">
            <div className="grid grid-cols-2 gap-3">
              <label className="text-sm"><span className="label">Logo</span><input type="file" accept="image/*" className="text-sm" onChange={(e) => image(e.target.files?.[0], "logo")} />
                {s.logo && <button className="mt-1 block text-xs underline" onClick={() => upS({ logo: "" })}>Retirer</button>}</label>
              <label className="text-sm"><span className="label">Signature / cachet (image)</span><input type="file" accept="image/*" className="text-sm" onChange={(e) => image(e.target.files?.[0], "stamp")} />
                {s.stamp && <button className="mt-1 block text-xs underline" onClick={() => upS({ stamp: "" })}>Retirer</button>}</label>
            </div>
            <div className="mt-3"><p className="label">Modèle de document</p>
              <div className="grid grid-cols-2 gap-2">
                {([["epure", "Épuré (noir et blanc)"], ["classique", "Classique (couleur)"]] as const).map(([k, l]) => (
                  <button key={k} onClick={() => upS({ template: k })} className={`rounded-lg border px-3 py-2 text-sm ${(s.template || "epure") === k ? "border-brand bg-brand-soft font-semibold" : "border-line bg-white"}`}>{l}</button>
                ))}
              </div></div>
            </ProGate>
            <label className="block"><span className="label">Paiement à l&apos;ordre de (facultatif)</span><input className="field" value={s.payTo || ""} onChange={(e) => upS({ payTo: e.target.value })} placeholder={s.seller.name || "Nom de l'entreprise"} /></label>
            <label className="block"><span className="label">Coordonnées de paiement (compte, Mobile Money…)</span><input className="field" value={s.account || ""} onChange={(e) => upS({ account: e.target.value })} placeholder="N° de compte 0123 4567 8901 / Orange Money 620 00 00 00" /></label>
            <label className="block"><span className="label">Conditions de paiement par défaut</span><input className="field" value={s.terms || ""} onChange={(e) => upS({ terms: e.target.value })} placeholder="Paiement sous 30 jours" /></label>
            <ProGate label="En-tête, pied de page et couleur : offres Pro / Entreprise">
            <label className="block"><span className="label">En-tête personnalisé (haut de page, facultatif)</span><textarea className="field h-16" value={s.headerText || ""} onChange={(e) => upS({ headerText: e.target.value })} placeholder="Ex. RCCM GC-KAL-2026-B-00000 · NIF 000000 · Kaloum, Conakry" /></label>
            <label className="mt-3 block"><span className="label">Pied de page personnalisé (bas de page, facultatif)</span><textarea className="field h-16" value={s.footerText || ""} onChange={(e) => upS({ footerText: e.target.value })} placeholder="Ex. Merci pour votre confiance · Garantie 7 jours · www.votresite.com" /></label>
            <div className="mt-3"><p className="label">Couleur des documents (modèle Classique)</p><div className="flex gap-2">{COLORS.map((c) => <button key={c} onClick={() => upS({ color: c })} className={`h-8 w-8 rounded-full ${s.color === c ? "ring-2 ring-ink ring-offset-2" : ""}`} style={{ background: c }} aria-label={`Couleur ${c}`} />)}</div></div>
            </ProGate>
            <p className="text-xs text-muted">Pas encore de logo ? Créez-le gratuitement avec notre <a href="/image/createur-logo/" className="font-medium text-brand underline">créateur de logo</a>.</p>
          </div>
        )}

        {tab === "historique" && (
          <div className="space-y-2">
            {history.length === 0 && <p className="text-sm text-muted">Aucun document enregistré pour l&apos;instant.</p>}
            {history.map((h) => {
              const t = h.lines.reduce((a, l) => a + num(l.qty) * num(l.price), 0) * (1 - num(h.discount) / 100) * (1 + num(h.vat) / 100);
              return (
                <div key={h.id} className="rounded-lg border border-line bg-white p-3">
                  <div className="flex items-center justify-between gap-2">
                    <div><b>{h.number}</b> <span className="text-xs text-muted">· {KINDS.find((k) => k.id === h.kind)?.label} · {frDate(h.date)}</span><div className="text-sm">{h.client.name || "—"}</div></div>
                    <div className="text-right"><div className="font-semibold">{fmt(t)} {moneyLabel(h.currency)}</div>
                      <select className="mt-1 rounded border border-line text-xs" value={h.status} onChange={(e) => { const n = history.map((x) => (x.id === h.id ? { ...x, status: e.target.value as DocData["status"] } : x)); setHistory(n); save("factures", n); }}>
                        <option value="brouillon">Brouillon</option><option value="envoyé">Envoyé</option><option value="payé">Payé</option>
                      </select></div>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-3 text-xs">
                    <button className="font-medium text-brand underline" onClick={() => { setD(h); setTab("doc"); }}>Ouvrir</button>
                    {h.kind === "DEVIS" && <button className="underline" onClick={() => convert(h, "FACTURE")}>→ Transformer en facture</button>}
                    {h.kind === "PROFORMA" && <button className="underline" onClick={() => convert(h, "FACTURE")}>→ Transformer en facture</button>}
                    {h.kind === "FACTURE" && <button className="underline" onClick={() => convert(h, "REÇU")}>→ Faire le reçu</button>}
                    {h.kind === "FACTURE" && <button className="underline" onClick={() => convert(h, "BON DE LIVRAISON")}>→ Bon de livraison</button>}
                    <button className="underline" onClick={() => { setD({ ...h, id: uid(), number: nextNumber(h.kind, s.counters), date: today(), status: "brouillon" }); setTab("doc"); }}>Dupliquer</button>
                    <button className="text-red-600 underline" onClick={() => { if (confirm("Supprimer ce document ?")) { const n = history.filter((x) => x.id !== h.id); setHistory(n); save("factures", n); } }}>Supprimer</button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="min-w-0 space-y-4">
        {premium && (
          <div className="flex gap-1 rounded-lg bg-paper p-1 sm:w-fit">
            {([["epure", "Modèle Épuré"], ["classique", "Modèle Classique"]] as const).map(([k, l]) => (
              <button key={k} onClick={() => upS({ template: k })} className={`rounded-md px-3 py-1.5 text-sm font-semibold ${(s.template || "epure") === k ? "bg-white text-brand shadow-sm" : "text-muted"}`}>{l}</button>
            ))}
          </div>
        )}
        <DocActions name={`${d.kind.toLowerCase().replace(/\s+/g, "-").replace("ç", "c")}-${d.number}`} />
        <A4Preview sign="factures">{(es.template || "epure") === "epure" ? <PaperEpure d={d} s={es} /> : <Paper d={d} s={es} />}</A4Preview>
        <p className="text-xs text-muted">🔒 Vos documents, clients et réglages restent dans cet appareil. Pensez à enregistrer chaque document pour le retrouver dans l&apos;historique.</p>
      </div>
    </div>
  );
}
