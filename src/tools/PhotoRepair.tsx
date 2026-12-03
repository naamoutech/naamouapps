"use client";
import { useEffect, useRef, useState } from "react";
import { inpaint } from "./image/inpaint";
import { download } from "@/lib/format";

const MAX = 3000;

export default function PhotoRepair() {
  const [loaded, setLoaded] = useState(false);
  const [name, setName] = useState("photo");
  const [brush, setBrush] = useState(24);
  const [busy, setBusy] = useState(false);
  const [hasMask, setHasMask] = useState(false);
  const [compare, setCompare] = useState(false);
  const [adj, setAdj] = useState({ b: 100, c: 100, s: 100 });
  const view = useRef<HTMLCanvasElement>(null);
  const overlay = useRef<HTMLCanvasElement>(null);
  const work = useRef<HTMLCanvasElement | null>(null);
  const original = useRef<ImageData | null>(null);
  const history = useRef<ImageData[]>([]);
  const mask = useRef<Uint8Array | null>(null);
  const drawing = useRef(false);
  const last = useRef<[number, number] | null>(null);

  const paint = () => {
    const w = work.current, v = view.current;
    if (!w || !v) return;
    v.width = w.width; v.height = w.height;
    const g = v.getContext("2d")!;
    g.filter = `brightness(${adj.b}%) contrast(${adj.c}%) saturate(${adj.s}%)`;
    if (compare && original.current) g.putImageData(original.current, 0, 0); else g.drawImage(w, 0, 0);
    if (!compare && (adj.b !== 100 || adj.c !== 100 || adj.s !== 100)) { const t = document.createElement("canvas"); t.width = w.width; t.height = w.height; t.getContext("2d")!.drawImage(w, 0, 0); g.drawImage(t, 0, 0); }
    g.filter = "none";
  };
  useEffect(paint);

  const load = (f?: File) => {
    if (!f) return;
    const im = new Image();
    im.onload = () => {
      const s = Math.min(1, MAX / Math.max(im.naturalWidth, im.naturalHeight));
      const c = document.createElement("canvas"); c.width = Math.round(im.naturalWidth * s); c.height = Math.round(im.naturalHeight * s);
      const g = c.getContext("2d")!; g.drawImage(im, 0, 0, c.width, c.height);
      work.current = c;
      original.current = g.getImageData(0, 0, c.width, c.height);
      history.current = [];
      mask.current = new Uint8Array(c.width * c.height);
      const o = overlay.current!; o.width = c.width; o.height = c.height;
      setHasMask(false); setAdj({ b: 100, c: 100, s: 100 }); setName(f.name.replace(/\.[^.]+$/, "")); setLoaded(true);
      requestAnimationFrame(paint);
    };
    im.src = URL.createObjectURL(f);
  };

  const pos = (e: React.PointerEvent): [number, number] => {
    const o = overlay.current!, r = o.getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * o.width, ((e.clientY - r.top) / r.height) * o.height];
  };
  const stamp = (x: number, y: number) => {
    const o = overlay.current!, g = o.getContext("2d")!, m = mask.current!;
    const r = (brush / 2) * (o.width / o.getBoundingClientRect().width);
    g.fillStyle = "rgba(239, 68, 68, 0.55)";
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
    const W = o.width, H = o.height;
    for (let yy = Math.max(0, Math.floor(y - r)); yy <= Math.min(H - 1, Math.ceil(y + r)); yy++)
      for (let xx = Math.max(0, Math.floor(x - r)); xx <= Math.min(W - 1, Math.ceil(x + r)); xx++)
        if ((xx - x) ** 2 + (yy - y) ** 2 <= r * r) m[yy * W + xx] = 1;
  };
  const line = (a: [number, number], b: [number, number]) => {
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]), steps = Math.max(1, Math.ceil(d / 2));
    for (let i = 0; i <= steps; i++) stamp(a[0] + ((b[0] - a[0]) * i) / steps, a[1] + ((b[1] - a[1]) * i) / steps);
  };
  const clearMask = () => { mask.current?.fill(0); const o = overlay.current; o?.getContext("2d")!.clearRect(0, 0, o.width, o.height); setHasMask(false); };

  const repair = async () => {
    const w = work.current, m = mask.current;
    if (!w || !m) return;
    setBusy(true);
    await new Promise((r) => setTimeout(r, 30));
    const g = w.getContext("2d")!, data = g.getImageData(0, 0, w.width, w.height);
    history.current.push(new ImageData(new Uint8ClampedArray(data.data), w.width, w.height));
    if (history.current.length > 10) history.current.shift();
    // on élargit légèrement le masque pour effacer les bords du défaut
    const W = w.width, H = w.height, grown = new Uint8Array(m);
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const i = y * W + x; if (m[i] || m[i - 1] || m[i + 1] || m[i - W] || m[i + W]) grown[i] = 1; }
    inpaint(data.data, grown, W, H, 7);
    g.putImageData(data, 0, 0);
    clearMask(); setBusy(false); paint();
  };
  const undo = () => {
    const prev = history.current.pop(), w = work.current;
    if (prev && w) { w.getContext("2d")!.putImageData(prev, 0, 0); paint(); }
  };
  const save = () => {
    const w = work.current; if (!w) return;
    const c = document.createElement("canvas"); c.width = w.width; c.height = w.height;
    const g = c.getContext("2d")!; g.filter = `brightness(${adj.b}%) contrast(${adj.c}%) saturate(${adj.s}%)`; g.drawImage(w, 0, 0);
    c.toBlob((b) => b && download(b, `${name}-retouche.jpg`), "image/jpeg", 0.95);
  };

  return (
    <div className="space-y-5">
      {!loaded && (
        <label className="flex cursor-pointer flex-col items-center rounded-xl border-2 border-dashed border-line bg-paper px-6 py-10 text-center hover:border-brand">
          <span className="text-4xl">🩹</span>
          <span className="mt-2 font-semibold">Choisir une photo à retoucher</span>
          <span className="text-sm text-muted">Vieille photo abîmée, rayure, tache, petit objet ou texte à effacer</span>
          <input type="file" accept="image/*" className="hidden" onChange={(e) => load(e.target.files?.[0])} />
        </label>
      )}
      <div className={loaded ? "grid gap-6 lg:grid-cols-[1fr_280px]" : "hidden"}>
        <div className="relative overflow-hidden rounded-xl border border-line bg-stone-100">
          <div className="relative mx-auto w-fit">
            <canvas ref={view} className="block max-h-[72vh] max-w-full" />
            <canvas ref={overlay} className={`absolute inset-0 h-full w-full cursor-crosshair touch-none ${compare ? "opacity-0" : ""}`}
              onPointerDown={(e) => { (e.target as Element).setPointerCapture(e.pointerId); drawing.current = true; const p = pos(e); last.current = p; stamp(...p); setHasMask(true); }}
              onPointerMove={(e) => { if (!drawing.current) return; const p = pos(e); line(last.current!, p); last.current = p; }}
              onPointerUp={() => { drawing.current = false; }} />
          </div>
        </div>
        <div className="space-y-4">
          <div className="rounded-lg bg-brand-soft p-3 text-sm">
            <b>1.</b> Peignez en rouge la partie abîmée ou à effacer.<br /><b>2.</b> Cliquez sur « Réparer ».<br /><b>3.</b> Recommencez par petites zones si besoin.
          </div>
          <label className="block"><span className="label">Taille du pinceau : {brush}px</span>
            <input type="range" min={6} max={90} value={brush} onChange={(e) => setBrush(+e.target.value)} className="w-full accent-[#0f766e]" /></label>
          <div className="grid grid-cols-2 gap-2">
            <button className="btn col-span-2" onClick={repair} disabled={!hasMask || busy}>{busy ? "Réparation…" : "✨ Réparer"}</button>
            <button className="btn-ghost text-sm" onClick={clearMask} disabled={!hasMask}>Effacer le rouge</button>
            <button className="btn-ghost text-sm" onClick={undo}>↶ Annuler</button>
          </div>
          <button className="btn-ghost w-full text-sm" onPointerDown={() => setCompare(true)} onPointerUp={() => setCompare(false)} onPointerLeave={() => setCompare(false)}>👁️ Maintenir pour voir l&apos;original</button>
          <div className="space-y-2 border-t border-line pt-3">
            <p className="label">Réglages</p>
            {([["b", "Luminosité"], ["c", "Contraste"], ["s", "Couleurs"]] as const).map(([k, l]) => (
              <label key={k} className="block text-sm">{l} : {adj[k]} %
                <input type="range" min={50} max={150} value={adj[k]} onChange={(e) => setAdj({ ...adj, [k]: +e.target.value })} className="w-full accent-[#0f766e]" /></label>
            ))}
          </div>
          <button className="btn w-full" onClick={save}>Télécharger la photo</button>
          <label className="btn-ghost w-full cursor-pointer text-sm">Autre photo<input type="file" accept="image/*" className="hidden" onChange={(e) => load(e.target.files?.[0])} /></label>
          <p className="text-xs text-muted">La réparation reconstruit la zone à partir des pixels voisins, sans rien inventer : parfait pour rayures, taches, poussières, plis, petits objets ou dates incrustées. Pour une grande zone, avancez par petites touches.</p>
        </div>
      </div>
    </div>
  );
}
