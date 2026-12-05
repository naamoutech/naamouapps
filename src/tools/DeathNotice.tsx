"use client";
import { useEffect, useState } from "react";
import A4Preview from "@/components/A4Preview";
import DocActions from "@/components/DocActions";
import { load, save } from "@/lib/storage";

// Annonce de décès et programme funéraire. Ton sobre et respectueux. Partage WhatsApp.
interface Data { formule: string; defunt: string; age: string; dateDeces: string; lieuDeces: string; annonce: string; leveeDate: string; leveeLieu: string; priereDate: string; priereLieu: string; inhumDate: string; inhumLieu: string; message: string; contact: string }
const DEF: Data = { formule: "Musulmane", defunt: "", age: "", dateDeces: "", lieuDeces: "", annonce: "", leveeDate: "", leveeLieu: "", priereDate: "", priereLieu: "", inhumDate: "", inhumLieu: "", message: "", contact: "" };
const PHRASE: Record<string, string> = { Aucune: "", Musulmane: "Innâ lillâhi wa innâ ilayhi râji'ûn\n(« Nous appartenons à Dieu et à Lui nous retournons »)", Chrétienne: "« Que son âme repose en paix. »" };

function Paper({ d }: { d: Data }) {
  const prog: [string, string, string][] = [["Levée du corps", d.leveeDate, d.leveeLieu], ["Prière", d.priereDate, d.priereLieu], ["Inhumation", d.inhumDate, d.inhumLieu]];
  return (
    <div style={{ padding: "20mm", fontFamily: "Georgia, 'Times New Roman', serif", color: "#1c1917", minHeight: "297mm", textAlign: "center" }}>
      <div style={{ borderTop: "3px double #111827", borderBottom: "3px double #111827", padding: "6mm 0" }}>
        {PHRASE[d.formule] && <p style={{ whiteSpace: "pre-line", fontStyle: "italic", fontSize: "10.5pt", color: "#44403c" }}>{PHRASE[d.formule]}</p>}
        <p style={{ marginTop: "4mm", fontSize: "11pt", letterSpacing: "0.1em", color: "#57534e" }}>AVIS DE DÉCÈS</p>
        <p style={{ marginTop: "3mm", fontSize: "9.5pt" }}>{d.annonce || "La famille"} a la profonde douleur d&apos;annoncer le rappel à Dieu de</p>
        <p style={{ margin: "3mm 0", fontSize: "22pt", fontWeight: 700 }}>{d.defunt || "—"}</p>
        {d.age && <p style={{ fontSize: "10pt", color: "#57534e" }}>{d.age}</p>}
        <p style={{ marginTop: "2mm", fontSize: "10pt" }}>survenu{d.dateDeces ? ` le ${d.dateDeces}` : ""}{d.lieuDeces ? ` à ${d.lieuDeces}` : ""}.</p>
      </div>
      {prog.some(([, dd, ll]) => dd || ll) && (
        <div style={{ marginTop: "8mm", textAlign: "left", maxWidth: "120mm", marginLeft: "auto", marginRight: "auto" }}>
          <p style={{ textAlign: "center", fontSize: "11pt", letterSpacing: "0.08em", color: "#57534e" }}>PROGRAMME</p>
          {prog.filter(([, dd, ll]) => dd || ll).map(([t, dd, ll]) => (
            <div key={t} style={{ display: "flex", justifyContent: "space-between", borderBottom: "1px solid #e7e5e4", padding: "2.5mm 0" }}>
              <b>{t}</b><span>{[dd, ll].filter(Boolean).join(" — ")}</span>
            </div>
          ))}
        </div>
      )}
      {d.message && <p style={{ marginTop: "8mm", fontStyle: "italic", fontSize: "10.5pt" }}>{d.message}</p>}
      {d.contact && <p style={{ marginTop: "6mm", fontSize: "9pt", color: "#57534e" }}>Contact : {d.contact}</p>}
    </div>
  );
}

export default function DeathNotice() {
  const [d, setD] = useState<Data>(DEF);
  useEffect(() => { setD({ ...DEF, ...load<Partial<Data>>("annonce-deces", {}) }); }, []);
  const up = (p: Partial<Data>) => { const n = { ...d, ...p }; setD(n); save("annonce-deces", n); };
  const wa = () => {
    const prog = [["Levée du corps", d.leveeDate, d.leveeLieu], ["Prière", d.priereDate, d.priereLieu], ["Inhumation", d.inhumDate, d.inhumLieu]].filter(([, dd, ll]) => dd || ll).map(([t, dd, ll]) => `• ${t} : ${[dd, ll].filter(Boolean).join(" — ")}`).join("\n");
    const t = `${PHRASE[d.formule] ? PHRASE[d.formule].split("\n")[0] + "\n\n" : ""}AVIS DE DÉCÈS\n${d.annonce || "La famille"} a la profonde douleur d'annoncer le décès de ${d.defunt}${d.dateDeces ? `, survenu le ${d.dateDeces}` : ""}${d.lieuDeces ? ` à ${d.lieuDeces}` : ""}.\n${prog ? "\n" + prog + "\n" : ""}${d.message ? "\n" + d.message : ""}${d.contact ? `\n\nContact : ${d.contact}` : ""}`;
    window.open("https://wa.me/?text=" + encodeURIComponent(t), "_blank");
  };
  const f = (k: keyof Data, label: string, ph = "") => <label className="block"><span className="label">{label}</span><input className="field" value={d[k]} onChange={(e) => up({ [k]: e.target.value })} placeholder={ph} /></label>;

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,340px)_minmax(0,1fr)]">
      <div className="space-y-3">
        <label className="block"><span className="label">Formule</span><select className="field" value={d.formule} onChange={(e) => up({ formule: e.target.value })}>{Object.keys(PHRASE).map((x) => <option key={x}>{x}</option>)}</select></label>
        {f("annonce", "Annoncé par (famille)", "Ex. La famille Diallo")}
        {f("defunt", "Nom du défunt / de la défunte")}
        {f("age", "Âge ou dates (facultatif)", "Ex. 72 ans / 1953 – 2026")}
        <div className="grid grid-cols-2 gap-3">{f("dateDeces", "Décès le")}{f("lieuDeces", "À")}</div>
        <p className="label mb-0">Programme</p>
        <div className="grid grid-cols-2 gap-2">{f("leveeDate", "Levée du corps — date")}{f("leveeLieu", "Lieu")}</div>
        <div className="grid grid-cols-2 gap-2">{f("priereDate", "Prière — date")}{f("priereLieu", "Lieu")}</div>
        <div className="grid grid-cols-2 gap-2">{f("inhumDate", "Inhumation — date")}{f("inhumLieu", "Lieu")}</div>
        <label className="block"><span className="label">Message / condoléances</span><textarea className="field h-16" value={d.message} onChange={(e) => up({ message: e.target.value })} placeholder="La famille remercie pour vos prières et votre soutien." /></label>
        {f("contact", "Contact")}
        <button className="btn-ghost w-full" onClick={wa}>📲 Partager sur WhatsApp</button>
      </div>
      <div>
        <A4Preview sign="annonce-deces"><Paper d={d} /></A4Preview>
        <DocActions name={`avis-deces-${(d.defunt || "annonce").replace(/\s+/g, "-")}`} />
      </div>
    </div>
  );
}
