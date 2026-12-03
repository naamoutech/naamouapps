"use client";
import { useEffect, useMemo, useState } from "react";
import { MODELS, V, Doc } from "./letters/models";
import A4Preview from "@/components/A4Preview";
import DocActions from "@/components/DocActions";
import { load, save } from "@/lib/storage";
import { extractText, fill, findSlots, type Slot } from "./importer";
import { COUNTRIES } from "@/lib/africa";

function Page({ doc, header, hdr }: { doc: Doc; header: boolean; hdr: { name: string; motto: string } }) {
  const sigCols = doc.signatures.length > 1 ? "grid-cols-2" : "grid-cols-1";
  return (
    <div style={{ padding: "20mm 20mm 18mm", fontFamily: "Georgia, 'Times New Roman', serif", fontSize: "12pt", lineHeight: 1.55 }}>
      {doc.kind === "acte" && header && (
        <div style={{ textAlign: "center", fontSize: "10pt", marginBottom: "8mm", lineHeight: 1.3 }}>
          <div style={{ fontWeight: 700, letterSpacing: "0.08em" }}>{hdr.name}</div>
          {hdr.motto && <div style={{ fontStyle: "italic" }}>{hdr.motto}</div>}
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


function HeaderPicker({ hdr, onChange }: { hdr: { name: string; motto: string }; onChange: (h: { name: string; motto: string }) => void }) {
  return (
    <div className="space-y-2 rounded-lg border border-line p-3">
      <select className="field py-1.5 text-sm" value={COUNTRIES.some((c) => c.name === hdr.name) ? hdr.name : "__autre"} onChange={(e) => { const c = COUNTRIES.find((x) => x.name === e.target.value); onChange(c || { name: "", motto: "" }); }}>
        {COUNTRIES.map((c) => <option key={c.name} value={c.name}>{c.name}</option>)}
        <option value="__autre">Autre pays / texte libre…</option>
      </select>
      <input className="field py-1.5 text-sm" value={hdr.name} onChange={(e) => onChange({ ...hdr, name: e.target.value })} placeholder="Nom officiel du pays" />
      <input className="field py-1.5 text-sm" value={hdr.motto} onChange={(e) => onChange({ ...hdr, motto: e.target.value })} placeholder="Devise nationale" />
    </div>
  );
}

interface Custom { id: string; name: string; template: string; slots: Slot[]; header: boolean }

function CustomPage({ text, header, hdr }: { text: string; header: boolean; hdr: { name: string; motto: string } }) {
  const paras = text.split(/\n\s*\n/);
  return (
    <div style={{ padding: "20mm 20mm 18mm", fontFamily: "Georgia, 'Times New Roman', serif", fontSize: "12pt", lineHeight: 1.55 }}>
      {header && (
        <div style={{ textAlign: "center", fontSize: "10pt", marginBottom: "8mm", lineHeight: 1.3 }}>
          <div style={{ fontWeight: 700, letterSpacing: "0.08em" }}>{hdr.name}</div>
          {hdr.motto && <div style={{ fontStyle: "italic" }}>{hdr.motto}</div>}
        </div>
      )}
      {paras.map((p, i) => {
        const isTitle = p.length < 70 && !p.includes("\n") && p === p.toUpperCase() && /\p{L}/u.test(p);
        return isTitle
          ? <h1 key={i} style={{ textAlign: "center", fontSize: "15pt", fontWeight: 700, textDecoration: "underline", margin: "4mm 0 7mm" }}>{p}</h1>
          : <p key={i} style={{ marginBottom: "4mm", textAlign: "justify", whiteSpace: "pre-line" }}>{p}</p>;
      })}
    </div>
  );
}

function ImportPanel({ onSave, onCancel }: { onSave: (c: Custom) => void; onCancel: () => void }) {
  const [name, setName] = useState("");
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [labels, setLabels] = useState<Record<string, string>>({});
  const parsed = useMemo(() => (text.trim() ? findSlots(text) : null), [text]);
  const readFile = async (f?: File) => {
    if (!f) return;
    setBusy(true); setError("");
    try { const t = await extractText(f); if (!t) throw new Error(); setText(t); if (!name) setName(f.name.replace(/\.[^.]+$/, "")); }
    catch { setError("Impossible de lire ce fichier. Si c'est un PDF scanné (photo), copiez-collez plutôt le texte."); }
    setBusy(false);
  };
  return (
    <div className="space-y-3 rounded-xl border-2 border-dashed border-brand/40 bg-brand-soft/40 p-4">
      <p className="font-semibold">Importer mon modèle</p>
      <input className="field" placeholder="Nom du modèle (ex. Attestation de stage maison)" value={name} onChange={(e) => setName(e.target.value)} />
      <label className="btn-ghost w-full cursor-pointer text-sm">{busy ? "Lecture du fichier…" : "📄 Choisir un PDF ou un Word (.docx)"}
        <input type="file" accept=".pdf,.docx,.txt" className="hidden" onChange={(e) => readFile(e.target.files?.[0])} /></label>
      <textarea className="field min-h-40 text-sm" placeholder={"… ou collez le texte ici.\nMettez entre crochets ce qui change à chaque fois, ex. : Je soussigné [Nom], demeurant à [Adresse]…\nLes pointillés (……) sont aussi reconnus."} value={text} onChange={(e) => setText(e.target.value)} />
      {error && <p className="text-sm text-red-600">{error}</p>}
      {parsed && (
        <div className="rounded-lg bg-white p-3 text-sm">
          <p className="mb-2 font-semibold">{parsed.slots.length} champ(s) à remplir trouvé(s) — vous pouvez les renommer :</p>
          {parsed.slots.length === 0 && <p className="text-muted">Aucun champ trouvé. Ajoutez des [crochets] autour des parties variables.</p>}
          <div className="grid gap-1.5">
            {parsed.slots.map((sl) => <input key={sl.key} className="field py-1.5 text-sm" value={labels[sl.key] ?? sl.label} onChange={(e) => setLabels({ ...labels, [sl.key]: e.target.value })} />)}
          </div>
        </div>
      )}
      <div className="flex gap-2">
        <button className="btn" disabled={!parsed} onClick={() => parsed && onSave({ id: Math.random().toString(36).slice(2, 9), name: name.trim() || "Mon modèle", template: parsed.template, slots: parsed.slots.map((sl) => ({ ...sl, label: labels[sl.key] ?? sl.label })), header: false })}>Enregistrer le modèle</button>
        <button className="btn-ghost" onClick={onCancel}>Annuler</button>
      </div>
    </div>
  );
}

export default function Letters() {
  const [id, setId] = useState(MODELS[0].id);
  const [values, setValues] = useState<V>({});
  const [header, setHeader] = useState(true);
  const [edit, setEdit] = useState(false);
  const [customs, setCustoms] = useState<Custom[]>([]);
  const [importing, setImporting] = useState(false);
  const [hdr, setHdr] = useState(COUNTRIES[0]);
  const custom = id.startsWith("custom:") ? customs.find((c) => `custom:${c.id}` === id) : undefined;
  const model = MODELS.find((m) => m.id === id) || MODELS[0];

  useEffect(() => { setValues(load<V>("lettres", {})); setCustoms(load<Custom[]>("lettres-modeles", [])); setHdr(load("lettres-entete", COUNTRIES[0])); }, []);
  const upHdr = (h: { name: string; motto: string }) => { setHdr(h); save("lettres-entete", h); };
  const set = (k: string, v: string) => { const next = { ...values, [k]: v }; setValues(next); save("lettres", next); };
  const doc = useMemo(() => model.render(values), [model, values]);
  const groups = [...new Set(MODELS.map((m) => m.group))];
  const saveCustoms = (c: Custom[]) => { setCustoms(c); save("lettres-modeles", c); };
  const cv = (k: string) => (custom ? `${custom.id}_${k}` : k);

  return (
    <div className="grid gap-8 xl:grid-cols-[400px_1fr]">
      <div className="space-y-5">
        <label className="block"><span className="label">Modèle</span>
          <select className="field" value={id} onChange={(e) => { if (e.target.value === "__import") { setImporting(true); return; } setId(e.target.value); setEdit(false); }}>
            {customs.length > 0 && <optgroup label="Mes modèles">{customs.map((c) => <option key={c.id} value={`custom:${c.id}`}>{c.name}</option>)}</optgroup>}
            {groups.map((g) => (
              <optgroup key={g} label={g}>{MODELS.filter((m) => m.group === g).map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}</optgroup>
            ))}
            <option value="__import">➕ Importer mon modèle (PDF, Word ou texte)…</option>
          </select>
        </label>
        {!importing && <button className="btn-ghost w-full text-sm" onClick={() => setImporting(true)}>➕ Importer mon propre modèle</button>}
        {importing && <ImportPanel onCancel={() => setImporting(false)} onSave={(c) => { saveCustoms([c, ...customs]); setId(`custom:${c.id}`); setImporting(false); }} />}

        {custom ? (
          <>
            <div className="grid gap-3">
              {custom.slots.map((sl) => (
                <label key={sl.key}><span className="label">{sl.label}</span>
                  <input className="field" value={values[cv(sl.key)] || ""} onChange={(e) => set(cv(sl.key), e.target.value)} /></label>
              ))}
            </div>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={custom.header} onChange={(e) => saveCustoms(customs.map((c) => (c.id === custom.id ? { ...c, header: e.target.checked } : c)))} /> En-tête officiel du pays</label>
            {custom.header && <HeaderPicker hdr={hdr} onChange={upHdr} />}
            <button className="text-sm text-red-600 underline" onClick={() => { if (confirm(`Supprimer le modèle « ${custom.name} » ?`)) { saveCustoms(customs.filter((c) => c.id !== custom.id)); setId(MODELS[0].id); } }}>Supprimer ce modèle</button>
          </>
        ) : (
          <>
            {model.example && (
              <button className="btn-ghost w-full text-sm" onClick={() => { const next = { ...values, ...model.example }; setValues(next); save("lettres", next); }}>
                ✨ Remplir avec le modèle standard (exemple)
              </button>
            )}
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
            {doc.kind === "acte" && header && <HeaderPicker hdr={hdr} onChange={upHdr} />}
            {doc.kind === "acte" && (
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={header} onChange={(e) => setHeader(e.target.checked)} /> En-tête officiel du pays</label>
            )}
          </>
        )}
        <p className="rounded-lg bg-amber-50 p-3 text-xs text-amber-900">
          Modèle indicatif. Pour un terrain, un bail important ou une grosse somme, faites relire l&apos;acte par un notaire ou un juriste, et légalisez les signatures à la mairie.
        </p>
      </div>
      <div className="min-w-0 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <DocActions name={custom ? custom.name.replace(/\s+/g, "-") : model.id} />
          <button className="btn-ghost text-sm" onClick={() => setEdit(!edit)}>{edit ? "✓ Terminer les retouches" : "✏️ Retoucher le texte"}</button>
        </div>
        {edit && <p className="text-xs text-muted">Cliquez dans la page pour modifier le texte. Les retouches s&apos;effacent si vous changez un champ.</p>}
        <A4Preview editable={edit} sign="lettres">
          {custom ? <CustomPage text={fill(custom.template, Object.fromEntries(custom.slots.map((sl) => [sl.key, values[cv(sl.key)] || ""])))} header={custom.header} hdr={hdr} /> : <Page doc={doc} header={header} hdr={hdr} />}
        </A4Preview>
      </div>
    </div>
  );
}
