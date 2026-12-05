"use client";
import { useEffect, useRef, useState } from "react";
import A4Preview from "@/components/A4Preview";
import DocActions from "@/components/DocActions";
import { load, save } from "@/lib/storage";

// Gestion de réunion / formation / événement : ordre du jour, présence + signatures,
// décisions (vote), actions, notes. Export PDF local, aucune donnée envoyée.
interface Person { id: string; nom: string; fonction: string; present: boolean; sign: string }
interface Decision { id: string; texte: string; pour: string; contre: string; abst: string }
interface Action { id: string; tache: string; resp: string; echeance: string }
interface Data { titre: string; type: string; date: string; heure: string; lieu: string; organisateur: string; objet: string; ordre: string; notes: string; people: Person[]; decisions: Decision[]; actions: Action[] }
const uid = () => Math.random().toString(36).slice(2, 9);
const DEF: Data = { titre: "", type: "Réunion", date: "", heure: "", lieu: "", organisateur: "", objet: "", ordre: "", notes: "", people: [], decisions: [], actions: [] };

function SignPad({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const pos = (e: React.PointerEvent) => { const c = ref.current!; const r = c.getBoundingClientRect(); return { x: (e.clientX - r.left) * (c.width / r.width), y: (e.clientY - r.top) * (c.height / r.height) }; };
  const start = (e: React.PointerEvent) => { drawing.current = true; const ctx = ref.current!.getContext("2d")!; const p = pos(e); ctx.beginPath(); ctx.moveTo(p.x, p.y); };
  const moveP = (e: React.PointerEvent) => { if (!drawing.current) return; const ctx = ref.current!.getContext("2d")!; const p = pos(e); ctx.lineWidth = 2.5; ctx.lineCap = "round"; ctx.strokeStyle = "#111827"; ctx.lineTo(p.x, p.y); ctx.stroke(); };
  const end = () => { drawing.current = false; };
  const clear = () => { const c = ref.current!; c.getContext("2d")!.clearRect(0, 0, c.width, c.height); };
  return (
    <>
      <button className="rounded-md border border-line px-2 py-1 text-xs" onClick={() => setOpen(true)}>{value ? "✔ Signé — modifier" : "✍️ Signer"}</button>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={() => setOpen(false)}>
          <div className="w-full max-w-sm rounded-xl bg-white p-4" onClick={(e) => e.stopPropagation()}>
            <p className="mb-2 text-sm font-semibold">Signez dans le cadre</p>
            <canvas ref={ref} width={360} height={160} className="w-full touch-none rounded-lg border border-line bg-paper" onPointerDown={start} onPointerMove={moveP} onPointerUp={end} onPointerLeave={end} />
            <div className="mt-2 flex justify-between">
              <button className="btn-ghost" onClick={clear}>Effacer</button>
              <div className="flex gap-2"><button className="btn-ghost" onClick={() => setOpen(false)}>Annuler</button><button className="btn" onClick={() => { onChange(ref.current!.toDataURL("image/png")); setOpen(false); }}>Valider</button></div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function Paper({ d }: { d: Data }) {
  const th: React.CSSProperties = { padding: "2mm 3mm", fontSize: "8.5pt", color: "#78716c", textAlign: "left", borderBottom: "1px solid #d6d3d1" };
  const td: React.CSSProperties = { padding: "2mm 3mm", fontSize: "9.5pt", borderBottom: "1px solid #ede9e6", verticalAlign: "top" };
  const ordre = d.ordre.split("\n").map((x) => x.trim()).filter(Boolean);
  return (
    <div style={{ padding: "16mm", fontFamily: "Arial, Helvetica, sans-serif", fontSize: "10pt", color: "#1c1917", minHeight: "297mm" }}>
      <div style={{ borderBottom: "2px solid #0a4aa3", paddingBottom: "3mm" }}>
        <div style={{ fontSize: "9pt", color: "#0a4aa3", fontWeight: 700, letterSpacing: "0.05em" }}>{d.type.toUpperCase()}</div>
        <div style={{ fontSize: "16pt", fontWeight: 700 }}>{d.titre || "Compte rendu"}</div>
        <div style={{ fontSize: "9pt", color: "#57534e" }}>{[d.date, d.heure, d.lieu].filter(Boolean).join(" · ")}{d.organisateur ? ` — Organisé par ${d.organisateur}` : ""}</div>
      </div>
      {d.objet && <p style={{ marginTop: "4mm" }}><b>Objet :</b> {d.objet}</p>}
      {ordre.length > 0 && <div style={{ marginTop: "4mm" }}><b>Ordre du jour</b><ol style={{ margin: "1mm 0 0 5mm" }}>{ordre.map((o, i) => <li key={i}>{o}</li>)}</ol></div>}

      <div style={{ marginTop: "5mm" }}><b>Liste de présence</b>
        <table style={{ width: "100%", borderCollapse: "collapse", marginTop: "1.5mm" }}>
          <thead><tr><th style={th}>Nom</th><th style={th}>Fonction</th><th style={{ ...th, textAlign: "center" }}>Présent</th><th style={{ ...th, textAlign: "center" }}>Signature</th></tr></thead>
          <tbody>{d.people.length === 0 ? <tr><td style={td} colSpan={4}>—</td></tr> : d.people.map((p) => (
            <tr key={p.id}><td style={td}>{p.nom || "—"}</td><td style={td}>{p.fonction}</td><td style={{ ...td, textAlign: "center" }}>{p.present ? "Oui" : "Non"}</td><td style={{ ...td, textAlign: "center" }}>{p.sign ? <img src={p.sign} alt="" style={{ height: "11mm" }} /> : ""}</td></tr>
          ))}</tbody>
        </table>
      </div>

      {d.decisions.some((x) => x.texte) && <div style={{ marginTop: "5mm" }}><b>Décisions et votes</b>
        <table style={{ width: "100%", borderCollapse: "collapse", marginTop: "1.5mm" }}>
          <thead><tr><th style={th}>Décision</th><th style={{ ...th, textAlign: "center" }}>Pour</th><th style={{ ...th, textAlign: "center" }}>Contre</th><th style={{ ...th, textAlign: "center" }}>Abst.</th><th style={{ ...th, textAlign: "center" }}>Résultat</th></tr></thead>
          <tbody>{d.decisions.filter((x) => x.texte).map((x) => { const p = Number(x.pour) || 0, c = Number(x.contre) || 0; return (
            <tr key={x.id}><td style={td}>{x.texte}</td><td style={{ ...td, textAlign: "center" }}>{x.pour || 0}</td><td style={{ ...td, textAlign: "center" }}>{x.contre || 0}</td><td style={{ ...td, textAlign: "center" }}>{x.abst || 0}</td><td style={{ ...td, textAlign: "center", fontWeight: 700, color: p > c ? "#047857" : p < c ? "#b91c1c" : "#78716c" }}>{p > c ? "Adoptée" : p < c ? "Rejetée" : "Égalité"}</td></tr>
          ); })}</tbody>
        </table>
      </div>}

      {d.actions.some((x) => x.tache) && <div style={{ marginTop: "5mm" }}><b>Actions à suivre</b>
        <table style={{ width: "100%", borderCollapse: "collapse", marginTop: "1.5mm" }}>
          <thead><tr><th style={th}>Tâche</th><th style={th}>Responsable</th><th style={th}>Échéance</th></tr></thead>
          <tbody>{d.actions.filter((x) => x.tache).map((x) => <tr key={x.id}><td style={td}>{x.tache}</td><td style={td}>{x.resp}</td><td style={td}>{x.echeance}</td></tr>)}</tbody>
        </table>
      </div>}

      {d.notes && <div style={{ marginTop: "5mm" }}><b>Notes</b><div style={{ whiteSpace: "pre-wrap", marginTop: "1mm" }}>{d.notes}</div></div>}
      <div style={{ marginTop: "14mm", textAlign: "right", fontSize: "10pt" }}>L&apos;organisateur{d.organisateur ? ` — ${d.organisateur}` : ""}<br /><br />_____________________</div>
    </div>
  );
}

export default function MeetingManager() {
  const [d, setD] = useState<Data>(DEF);
  useEffect(() => { setD({ ...DEF, ...load<Partial<Data>>("gestion-reunion", {}) }); }, []);
  const up = (p: Partial<Data>) => { const n = { ...d, ...p }; setD(n); save("gestion-reunion", n); };
  const addP = () => up({ people: [...d.people, { id: uid(), nom: "", fonction: "", present: true, sign: "" }] });
  const upP = (id: string, p: Partial<Person>) => up({ people: d.people.map((x) => x.id === id ? { ...x, ...p } : x) });
  const delP = (id: string) => up({ people: d.people.filter((x) => x.id !== id) });
  const addD = () => up({ decisions: [...d.decisions, { id: uid(), texte: "", pour: "", contre: "", abst: "" }] });
  const upD = (id: string, p: Partial<Decision>) => up({ decisions: d.decisions.map((x) => x.id === id ? { ...x, ...p } : x) });
  const delD = (id: string) => up({ decisions: d.decisions.filter((x) => x.id !== id) });
  const addA = () => up({ actions: [...d.actions, { id: uid(), tache: "", resp: "", echeance: "" }] });
  const upA = (id: string, p: Partial<Action>) => up({ actions: d.actions.map((x) => x.id === id ? { ...x, ...p } : x) });
  const delA = (id: string) => up({ actions: d.actions.filter((x) => x.id !== id) });
  const rappel = () => { const t = `Rappel : ${d.type} « ${d.titre || "sans titre"} »${d.date ? ` le ${d.date}` : ""}${d.heure ? ` à ${d.heure}` : ""}${d.lieu ? `, ${d.lieu}` : ""}.${d.objet ? `\nObjet : ${d.objet}` : ""}`; window.open("https://wa.me/?text=" + encodeURIComponent(t), "_blank"); };
  const f = (k: keyof Data, label: string, ph = "") => <label className="block"><span className="label">{label}</span><input className="field" value={d[k] as string} onChange={(e) => up({ [k]: e.target.value } as Partial<Data>)} placeholder={ph} /></label>;

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)]">
      <div className="space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <label className="block"><span className="label">Type</span><select className="field" value={d.type} onChange={(e) => up({ type: e.target.value })}>{["Réunion", "Formation", "Assemblée", "Atelier", "Événement"].map((x) => <option key={x}>{x}</option>)}</select></label>
          {f("titre", "Titre", "Ex. Réunion mensuelle")}
        </div>
        <div className="grid grid-cols-3 gap-2">{f("date", "Date")}{f("heure", "Heure")}{f("lieu", "Lieu")}</div>
        {f("organisateur", "Organisateur")}
        {f("objet", "Objet")}
        <label className="block"><span className="label">Ordre du jour (une ligne par point)</span><textarea className="field h-20" value={d.ordre} onChange={(e) => up({ ordre: e.target.value })} /></label>

        <div>
          <div className="flex items-center justify-between"><span className="label mb-0">Présence et signatures</span><button className="text-sm text-brand underline" onClick={addP}>+ Participant</button></div>
          {d.people.map((p) => (
            <div key={p.id} className="mt-1 space-y-1 rounded-lg border border-line p-2">
              <div className="flex gap-2"><input className="field" value={p.nom} onChange={(e) => upP(p.id, { nom: e.target.value })} placeholder="Nom" /><input className="field" value={p.fonction} onChange={(e) => upP(p.id, { fonction: e.target.value })} placeholder="Fonction" /><button className="text-muted hover:text-red-600" onClick={() => delP(p.id)}>✕</button></div>
              <div className="flex items-center gap-3 text-sm">
                <label className="flex items-center gap-1"><input type="checkbox" checked={p.present} onChange={(e) => upP(p.id, { present: e.target.checked })} /> Présent</label>
                <SignPad value={p.sign} onChange={(v) => upP(p.id, { sign: v })} />
                {p.sign && <button className="text-xs text-muted underline" onClick={() => upP(p.id, { sign: "" })}>retirer</button>}
              </div>
            </div>
          ))}
        </div>

        <div>
          <div className="flex items-center justify-between"><span className="label mb-0">Décisions / votes</span><button className="text-sm text-brand underline" onClick={addD}>+ Décision</button></div>
          {d.decisions.map((x) => (
            <div key={x.id} className="mt-1 space-y-1 rounded-lg border border-line p-2">
              <div className="flex gap-2"><input className="field" value={x.texte} onChange={(e) => upD(x.id, { texte: e.target.value })} placeholder="Décision" /><button className="text-muted hover:text-red-600" onClick={() => delD(x.id)}>✕</button></div>
              <div className="grid grid-cols-3 gap-2"><input className="field" inputMode="numeric" value={x.pour} onChange={(e) => upD(x.id, { pour: e.target.value })} placeholder="Pour" /><input className="field" inputMode="numeric" value={x.contre} onChange={(e) => upD(x.id, { contre: e.target.value })} placeholder="Contre" /><input className="field" inputMode="numeric" value={x.abst} onChange={(e) => upD(x.id, { abst: e.target.value })} placeholder="Abst." /></div>
            </div>
          ))}
        </div>

        <div>
          <div className="flex items-center justify-between"><span className="label mb-0">Actions à suivre</span><button className="text-sm text-brand underline" onClick={addA}>+ Action</button></div>
          {d.actions.map((x) => (
            <div key={x.id} className="mt-1 flex gap-2"><input className="field" value={x.tache} onChange={(e) => upA(x.id, { tache: e.target.value })} placeholder="Tâche" /><input className="field w-28" value={x.resp} onChange={(e) => upA(x.id, { resp: e.target.value })} placeholder="Qui" /><input className="field w-24" value={x.echeance} onChange={(e) => upA(x.id, { echeance: e.target.value })} placeholder="Quand" /><button className="text-muted hover:text-red-600" onClick={() => delA(x.id)}>✕</button></div>
          ))}
        </div>

        <label className="block"><span className="label">Notes</span><textarea className="field h-20" value={d.notes} onChange={(e) => up({ notes: e.target.value })} /></label>
        <button className="btn-ghost w-full" onClick={rappel}>📲 Envoyer un rappel (WhatsApp)</button>
      </div>
      <div>
        <A4Preview sign="gestion-reunion"><Paper d={d} /></A4Preview>
        <DocActions name={`compte-rendu-${(d.titre || "reunion").replace(/\s+/g, "-")}`} />
        <p className="mt-2 text-xs text-muted">Tout reste dans votre appareil. Export PDF via « Télécharger en PDF / Imprimer ».</p>
      </div>
    </div>
  );
}
