"use client";
import { useEffect, useRef, useState } from "react";
import { load, save } from "@/lib/storage";

// Signature électronique : trois éléments indépendants (signature, nom, date) à placer
// n'importe où sur la page, à déplacer et à redimensionner sans déformation.

export type SigItem = { id: "sig" | "name" | "date"; x: number; y: number; w: number };
export interface SigState { image: string; name: string; date: string; items: SigItem[] }

const MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
const today = () => new Date().toISOString().slice(0, 10);
export const sigDate = (s: string) => { if (!s) return ""; const [y, m, d] = s.split("-").map(Number); return `Signé le ${d === 1 ? "1er" : d} ${MOIS[m - 1]} ${y}`; };
export const EMPTY_SIG: SigState = { image: "", name: "", date: today(), items: [] };

// Rend les pixels presque blancs transparents (signature scannée ou photographiée)
async function cleanUpload(file: File): Promise<string> {
  const img = await createImageBitmap(file);
  const k = Math.min(1, 900 / Math.max(img.width, img.height));
  const c = document.createElement("canvas"); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
  const g = c.getContext("2d")!; g.drawImage(img, 0, 0, c.width, c.height);
  const d = g.getImageData(0, 0, c.width, c.height);
  for (let i = 0; i < d.data.length; i += 4) {
    const lum = (d.data[i] + d.data[i + 1] + d.data[i + 2]) / 3;
    if (lum > 200) d.data[i + 3] = 0; else if (lum > 150) d.data[i + 3] = Math.round(((200 - lum) / 50) * 255);
  }
  g.putImageData(d, 0, 0);
  return trim(c);
}
// Recadre l'image au plus près du trait
function trim(c: HTMLCanvasElement) {
  const g = c.getContext("2d")!, { data, width: w, height: h } = g.getImageData(0, 0, c.width, c.height);
  let x0 = w, y0 = h, x1 = 0, y1 = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (data[(y * w + x) * 4 + 3] > 20) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 <= x0) return c.toDataURL("image/png");
  const pad = 6, o = document.createElement("canvas");
  o.width = x1 - x0 + pad * 2; o.height = y1 - y0 + pad * 2;
  o.getContext("2d")!.drawImage(c, x0 - pad, y0 - pad, o.width, o.height, 0, 0, o.width, o.height);
  return o.toDataURL("image/png");
}

function Pad({ onDone, onCancel }: { onDone: (url: string) => void; onCancel: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const [ink, setInk] = useState("#0b2a6f");
  const [empty, setEmpty] = useState(true);
  useEffect(() => { const c = ref.current!; c.width = 1000; c.height = 360; }, []);
  const pos = (e: React.PointerEvent) => { const c = ref.current!, r = c.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * c.width, ((e.clientY - r.top) / r.height) * c.height]; };
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4" onClick={onCancel}>
      <div className="w-full max-w-2xl rounded-2xl bg-white p-5 shadow-xl" onClick={(e) => e.stopPropagation()}>
        <p className="mb-2 font-semibold">Signez dans le cadre (souris ou doigt)</p>
        <canvas ref={ref} className="h-48 w-full touch-none rounded-xl border-2 border-dashed border-line bg-white"
          onPointerDown={(e) => { (e.target as Element).setPointerCapture(e.pointerId); drawing.current = true; const g = ref.current!.getContext("2d")!; const [x, y] = pos(e); g.beginPath(); g.moveTo(x, y); }}
          onPointerMove={(e) => { if (!drawing.current) return; const g = ref.current!.getContext("2d")!; const [x, y] = pos(e); g.lineWidth = 5; g.lineCap = "round"; g.lineJoin = "round"; g.strokeStyle = ink; g.lineTo(x, y); g.stroke(); setEmpty(false); }}
          onPointerUp={() => (drawing.current = false)} />
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {["#0b2a6f", "#111111", "#1d4ed8"].map((c) => <button key={c} onClick={() => setInk(c)} className={`h-7 w-7 rounded-full ${ink === c ? "ring-2 ring-offset-2 ring-brand" : ""}`} style={{ background: c }} aria-label="Couleur de l'encre" />)}
          <button className="btn-ghost ml-auto px-3 py-1.5 text-sm" onClick={() => { const c = ref.current!; c.getContext("2d")!.clearRect(0, 0, c.width, c.height); setEmpty(true); }}>Effacer</button>
          <button className="btn-ghost px-3 py-1.5 text-sm" onClick={onCancel}>Annuler</button>
          <button className="btn px-3 py-1.5 text-sm" disabled={empty} onClick={() => onDone(trim(ref.current!))}>Valider la signature</button>
        </div>
      </div>
    </div>
  );
}

/** Barre d'outils : créer la signature, le nom et la date, et les poser sur la page. */
export function SignatureTools({ state, setState }: { state: SigState; setState: (s: SigState) => void }) {
  const [pad, setPad] = useState(false);
  const has = (id: SigItem["id"]) => state.items.some((i) => i.id === id);
  const place = (id: SigItem["id"], extra: Partial<SigState> = {}) => {
    const defaults: Record<SigItem["id"], SigItem> = { sig: { id: "sig", x: 470, y: 860, w: 200 }, name: { id: "name", x: 470, y: 960, w: 200 }, date: { id: "date", x: 470, y: 995, w: 200 } };
    setState({ ...state, ...extra, items: has(id) ? state.items : [...state.items, defaults[id]] });
  };
  const remove = (id: SigItem["id"]) => setState({ ...state, items: state.items.filter((i) => i.id !== id) });
  return (
    <div className="rounded-xl border border-line bg-white p-3">
      <p className="mb-2 text-sm font-semibold">✍️ Signature du document</p>
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <button className="btn-ghost px-3 py-1.5 text-sm" onClick={() => setPad(true)}>Signer à l&apos;écran</button>
        <label className="btn-ghost cursor-pointer px-3 py-1.5 text-sm">Importer une signature<input type="file" accept="image/*" className="hidden" onChange={async (e) => { const f = e.target.files?.[0]; if (f) { const url = await cleanUpload(f); save("signature-image", url); place("sig", { image: url }); } }} /></label>
        {state.image && !has("sig") && <button className="btn-ghost px-3 py-1.5 text-sm" onClick={() => place("sig")}>Poser ma signature</button>}
        {has("sig") && <button className="text-xs text-red-600 underline" onClick={() => remove("sig")}>Retirer la signature</button>}
      </div>
      <div className="mt-2 grid gap-2 sm:grid-cols-2">
        <div className="flex gap-1">
          <input className="field py-1.5 text-sm" placeholder="Nom du signataire" value={state.name} onChange={(e) => { save("signature-nom", e.target.value); setState({ ...state, name: e.target.value }); }} />
          {has("name") ? <button className="btn-ghost px-2 py-1 text-xs" onClick={() => remove("name")}>Retirer</button> : <button className="btn-ghost px-2 py-1 text-xs" disabled={!state.name} onClick={() => place("name")}>Poser</button>}
        </div>
        <div className="flex gap-1">
          <input className="field py-1.5 text-sm" type="date" value={state.date} onChange={(e) => setState({ ...state, date: e.target.value })} />
          {has("date") ? <button className="btn-ghost px-2 py-1 text-xs" onClick={() => remove("date")}>Retirer</button> : <button className="btn-ghost px-2 py-1 text-xs" onClick={() => place("date")}>Poser</button>}
        </div>
      </div>
      {state.items.length > 0 && <p className="mt-2 text-xs text-muted">Glissez chaque élément à l&apos;endroit voulu sur la page. Tirez le coin bleu pour agrandir ou réduire (sans déformation).</p>}
      {pad && <Pad onCancel={() => setPad(false)} onDone={(url) => { save("signature-image", url); setPad(false); place("sig", { image: url }); }} />}
    </div>
  );
}

/** Calque posé sur la page A4 (dans la zone imprimée). */
export function SignatureLayer({ state, setState }: { state: SigState; setState: (s: SigState) => void }) {
  const layer = useRef<HTMLDivElement>(null);
  const action = useRef<{ id: SigItem["id"]; mode: "move" | "resize"; sx: number; sy: number; start: SigItem; scale: number } | null>(null);
  const begin = (e: React.PointerEvent, id: SigItem["id"], mode: "move" | "resize") => {
    e.stopPropagation(); e.preventDefault();
    (e.target as Element).setPointerCapture(e.pointerId);
    const r = layer.current!.getBoundingClientRect();
    action.current = { id, mode, sx: e.clientX, sy: e.clientY, start: state.items.find((i) => i.id === id)!, scale: r.width / 794 };
  };
  const move = (e: React.PointerEvent) => {
    const a = action.current; if (!a) return;
    const dx = (e.clientX - a.sx) / a.scale, dy = (e.clientY - a.sy) / a.scale;
    const items = state.items.map((i) => {
      if (i.id !== a.id) return i;
      if (a.mode === "move") return { ...i, x: Math.max(0, Math.min(794 - 20, a.start.x + dx)), y: Math.max(0, a.start.y + dy) };
      return { ...i, w: Math.max(50, Math.min(600, a.start.w + Math.max(dx, dy * 2))) };
    });
    setState({ ...state, items });
  };
  if (!state.items.length) return null;
  return (
    <div ref={layer} className="pointer-events-none absolute inset-0" onPointerMove={move} onPointerUp={() => (action.current = null)}>
      {state.items.map((it) => (
        <div key={it.id} className="sig-item group pointer-events-auto absolute cursor-move select-none" style={{ left: it.x, top: it.y, width: it.w }}
          onPointerDown={(e) => begin(e, it.id, "move")} onPointerMove={move} onPointerUp={() => (action.current = null)}>
          {it.id === "sig" && state.image && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={state.image} alt="Signature" draggable={false} style={{ width: "100%", height: "auto", display: "block" }} />
          )}
          {it.id === "name" && <div style={{ fontSize: it.w / 11, fontWeight: 700, fontFamily: "Georgia, serif", whiteSpace: "nowrap", lineHeight: 1.2 }}>{state.name}</div>}
          {it.id === "date" && <div style={{ fontSize: it.w / 13, fontFamily: "Georgia, serif", whiteSpace: "nowrap", lineHeight: 1.2 }}>{sigDate(state.date)}</div>}
          <span className="no-print pointer-events-none absolute -inset-1 rounded border border-dashed border-brand/60 opacity-60 group-hover:opacity-100" />
          <span className="no-print absolute -bottom-2 -right-2 h-4 w-4 cursor-nwse-resize rounded-full border-2 border-white bg-brand shadow" onPointerDown={(e) => begin(e, it.id, "resize")} />
        </div>
      ))}
    </div>
  );
}

export function useSignature(key: string) {
  const [state, setStateRaw] = useState<SigState>(EMPTY_SIG);
  useEffect(() => {
    const saved = load<SigState | null>(`signature-${key}`, null);
    setStateRaw({ ...EMPTY_SIG, ...(saved || {}), image: load("signature-image", "") || saved?.image || "", name: saved?.name || load("signature-nom", ""), date: today() });
  }, [key]);
  const setState = (s: SigState) => { setStateRaw(s); save(`signature-${key}`, { ...s, image: "" }); };
  return [state, setState] as const;
}
