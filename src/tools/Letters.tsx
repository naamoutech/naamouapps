"use client";
import { useEffect, useMemo, useState } from "react";
import { MODELS, V, Doc } from "./letters/models";
import A4Preview from "@/components/A4Preview";
import DocActions from "@/components/DocActions";
import { load, save } from "@/lib/storage";

function Page({ doc, header }: { doc: Doc; header: boolean }) {
  const sigCols = doc.signatures.length > 1 ? "grid-cols-2" : "grid-cols-1";
  return (
    <div style={{ padding: "20mm 20mm 18mm", fontFamily: "Georgia, 'Times New Roman', serif", fontSize: "12pt", lineHeight: 1.55 }}>
      {doc.kind === "acte" && header && (
        <div style={{ textAlign: "center", fontSize: "10pt", marginBottom: "8mm", lineHeight: 1.3 }}>
          <div style={{ fontWeight: 700, letterSpacing: "0.08em" }}>RÉPUBLIQUE DE GUINÉE</div>
          <div style={{ fontStyle: "italic" }}>Travail – Justice – Solidarité</div>
        </div>
      )}
      {doc.sender && (
        <div style={{ marginBottom: "6mm" }}>{doc.sender.map((l, i) => <div key={i} style={{ fontWeight: i === 0 ? 700 : 400 }}>{l}</div>)}</div>
      )}
      {doc.kind === "lettre" && (
        <>
          <div style={{ marginLeft: "50%", marginBottom: "6mm" }}>
            <div style={{ marginBottom: "4mm" }}>{doc.place}</div>
            <div>À l'attention de</div>
            {doc.recipient?.map((l, i) => <div key={i} style={{ fontWeight: 700 }}>{l}</div>)}
          </div>
          {doc.object && <p style={{ marginBottom: "6mm" }}><b><u>Objet</u> : {doc.object}</b></p>}
        </>
      )}
      {doc.title && <h1 style={{ textAlign: "center", fontSize: "16pt", fontWeight: 700, letterSpacing: "0.04em", margin: "4mm 0 8mm", textDecoration: "underline" }}>{doc.title}</h1>}
      {doc.body.map((p, i) => (
        <p key={i} style={{ marginBottom: "3.5mm", textAlign: "justify", fontWeight: /^[A-ZÀÂÇÉÈÊËÎÏÔÛÙ ':]+:?$/.test(p) ? 700 : 400 }}>
          {/^Article \d+ – [^.]+\./.test(p) ? <><b>{p.slice(0, p.indexOf(".") + 1)}</b>{p.slice(p.indexOf(".") + 1)}</> : p}</p>
      ))}
      {doc.kind === "acte" && <p style={{ marginTop: "6mm" }}>{doc.place}</p>}
      <div className={`grid ${sigCols}`} style={{ marginTop: "10mm", gap: "10mm", textAlign: doc.signatures.length > 1 ? "center" : "right" }}>
        {doc.signatures.map((s, i) => (
          <div key={i} style={{ minHeight: "28mm" }}>{s.split("\n").map((l, j) => <div key={j} style={{ fontWeight: j === 0 ? 700 : 400, fontSize: j ? "10pt" : "12pt" }}>{l}</div>)}</div>
        ))}
      </div>
      {doc.witnesses && (
        <div className="grid grid-cols-2" style={{ marginTop: "6mm", gap: "10mm", textAlign: "center" }}>
          {[1, 2].map((n) => <div key={n} style={{ minHeight: "26mm" }}><b>Témoin {n}</b><div style={{ fontSize: "10pt" }}>Nom, n° de pièce, signature</div></div>)}
        </div>
      )}
      {doc.legalisation && (
        <div style={{ marginTop: "6mm", border: "1px dashed #999", padding: "4mm", fontSize: "10pt", width: "70mm" }}>
          Signature(s) légalisée(s) à la mairie / commune de : ………………<br />le ………………
        </div>
      )}
    </div>
  );
}

export default function Letters() {
  const [id, setId] = useState(MODELS[0].id);
  const [values, setValues] = useState<V>({});
  const [header, setHeader] = useState(true);
  const [edit, setEdit] = useState(false);
  const model = MODELS.find((m) => m.id === id)!;

  useEffect(() => { setValues(load<V>("lettres", {})); }, []);
  const set = (k: string, v: string) => { const next = { ...values, [k]: v }; setValues(next); save("lettres", next); };
  const doc = useMemo(() => model.render(values), [model, values]);
  const groups = [...new Set(MODELS.map((m) => m.group))];

  return (
    <div className="grid gap-8 xl:grid-cols-[400px_1fr]">
      <div className="space-y-5">
        <label className="block"><span className="label">Modèle</span>
          <select className="field" value={id} onChange={(e) => { setId(e.target.value); setEdit(false); }}>
            {groups.map((g) => (
              <optgroup key={g} label={g}>{MODELS.filter((m) => m.group === g).map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}</optgroup>
            ))}
          </select>
        </label>
        <div className="grid grid-cols-2 gap-3">
          {model.fields.map((f) => (
            <label key={f.k} className={f.half ? "" : "col-span-2"}>
              <span className="label">{f.label}</span>
              {f.type === "textarea" ? (
                <textarea className="field min-h-20" value={values[f.k] || ""} placeholder={f.ph} onChange={(e) => set(f.k, e.target.value)} />
              ) : (
                <input className="field" type={f.type === "date" ? "date" : "text"} inputMode={f.type === "number" ? "decimal" : undefined}
                  value={values[f.k] || ""} placeholder={f.ph} onChange={(e) => set(f.k, e.target.value)} />
              )}
            </label>
          ))}
        </div>
        {doc.kind === "acte" && (
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={header} onChange={(e) => setHeader(e.target.checked)} /> En-tête « République de Guinée »</label>
        )}
        <p className="rounded-lg bg-amber-50 p-3 text-xs text-amber-900">
          Modèle indicatif. Pour un terrain, un bail important ou une grosse somme, faites relire l'acte par un notaire ou un juriste, et légalisez les signatures à la mairie.
        </p>
      </div>
      <div className="min-w-0 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <DocActions name={model.id} />
          <button className="btn-ghost text-sm" onClick={() => setEdit(!edit)}>{edit ? "✓ Terminer les retouches" : "✏️ Retoucher le texte"}</button>
        </div>
        {edit && <p className="text-xs text-muted">Cliquez dans la page pour modifier le texte. Les retouches s'effacent si vous changez un champ.</p>}
        <A4Preview editable={edit}><Page doc={doc} header={header} /></A4Preview>
      </div>
    </div>
  );
}
