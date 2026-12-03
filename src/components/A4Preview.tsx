"use client";
import { useEffect, useRef, useState } from "react";
import { SignatureLayer, SignatureTools, useSignature } from "./Signature";
import { load, save } from "@/lib/storage";

// Mise en forme commune à tous les documents A4 (police, taille, alignement, interligne, couleur)
interface Fmt { font: string; zoom: number; align: string; lh: number; color: string }
const FMT0: Fmt = { font: "", zoom: 1, align: "", lh: 0, color: "" };
const FONTS = [["Modèle", ""], ["Arial", "Arial, Helvetica, sans-serif"], ["Calibri", "Calibri, Carlito, 'Segoe UI', sans-serif"], ["Times", "'Times New Roman', Times, serif"], ["Georgia", "Georgia, serif"], ["Verdana", "Verdana, sans-serif"], ["Garamond", "Garamond, 'EB Garamond', serif"]];

function FormatBar({ f, set }: { f: Fmt; set: (f: Fmt) => void }) {
  const [open, setOpen] = useState(false);
  const btn = (on: boolean) => `rounded-md px-2.5 py-1.5 text-sm ${on ? "bg-white font-semibold text-brand shadow-sm" : "text-muted"}`;
  return (
    <div className="no-print rounded-xl border border-line bg-white">
      <button className="flex w-full items-center justify-between px-4 py-2.5 text-sm font-semibold" onClick={() => setOpen(!open)}>
        <span>🎨 Mise en forme du document</span><span className="text-muted">{open ? "▲" : "▼"}</span>
      </button>
      {open && (
        <div className="grid gap-3 border-t border-line p-4 sm:grid-cols-2">
          <label><span className="label">Police</span>
            <select className="field py-1.5" value={f.font} onChange={(e) => set({ ...f, font: e.target.value })}>{FONTS.map(([l, v]) => <option key={l} value={v} style={{ fontFamily: v || undefined }}>{l}</option>)}</select></label>
          <label><span className="label">Taille du texte : {Math.round(f.zoom * 100)} %</span>
            <input type="range" min={0.85} max={1.25} step={0.05} value={f.zoom} onChange={(e) => set({ ...f, zoom: +e.target.value })} className="w-full accent-[#0a4aa3]" /></label>
          <div><span className="label">Alignement des paragraphes</span>
            <div className="flex flex-wrap gap-1 rounded-lg bg-paper p-1">{[["Modèle", ""], ["Gauche", "left"], ["Justifié", "justify"], ["Centré", "center"], ["Droite", "right"]].map(([l, v]) => <button key={l} className={btn(f.align === v)} onClick={() => set({ ...f, align: v })}>{l}</button>)}</div></div>
          <div><span className="label">Interligne</span>
            <div className="flex flex-wrap gap-1 rounded-lg bg-paper p-1">{[["Modèle", 0], ["Serré", 1.2], ["Normal", 1.5], ["Aéré", 1.8]].map(([l, v]) => <button key={l} className={btn(f.lh === v)} onClick={() => set({ ...f, lh: v as number })}>{l}</button>)}</div></div>
          <div className="flex items-center gap-3"><span className="label mb-0">Couleur du texte</span>
            <input type="color" value={f.color || "#111111"} onChange={(e) => set({ ...f, color: e.target.value })} className="h-9 w-12 rounded border border-line" />
            {f.color && <button className="text-xs text-muted underline" onClick={() => set({ ...f, color: "" })}>Par défaut</button>}</div>
          <button className="justify-self-start text-sm text-muted underline sm:justify-self-end" onClick={() => set(FMT0)}>Réinitialiser</button>
        </div>
      )}
    </div>
  );
}

// Affiche une page A4 réduite pour tenir dans la colonne, sans changer la taille imprimée.
export default function A4Preview({ children, editable = false, sign }: { children: React.ReactNode; editable?: boolean; sign?: string }) {
  const [sig, setSig] = useSignature(sign || "doc");
  const fkey = `mise-en-forme-${sign || "doc"}`;
  const [fmt, setFmtState] = useState<Fmt>(FMT0);
  useEffect(() => { setFmtState({ ...FMT0, ...load<Partial<Fmt>>(fkey, {}) }); }, [fkey]);
  const setFmt = (f: Fmt) => { setFmtState(f); save(fkey, f); };
  const box = useRef<HTMLDivElement>(null);
  const page = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const [h, setH] = useState(1123);
  useEffect(() => {
    const fit = () => box.current && setScale(Math.min(1, box.current.clientWidth / 794));
    fit();
    const ro = new ResizeObserver(() => { fit(); if (page.current) setH(page.current.offsetHeight); });
    if (box.current) ro.observe(box.current);
    if (page.current) ro.observe(page.current);
    return () => ro.disconnect();
  }, []);
  return (
    <div className="w-full min-w-0 space-y-3">
    <FormatBar f={fmt} set={setFmt} />
    {sign && <SignatureTools state={sig} setState={setSig} />}
    <div ref={box} className="w-full min-w-0">
      <div style={{ height: h * scale, width: 794 * scale, overflow: "hidden" }}>
        <div ref={page} id="print-area" className="a4 relative origin-top-left" style={{ transform: `scale(${scale})` }}
          contentEditable={editable} suppressContentEditableWarning spellCheck={editable}>
          <div className="doc-fmt" data-font={fmt.font ? "1" : undefined} data-align={fmt.align || undefined} data-lh={fmt.lh ? "1" : undefined}
            style={{ fontFamily: fmt.font || undefined, color: fmt.color || undefined, lineHeight: fmt.lh || undefined, ...(fmt.zoom !== 1 ? { zoom: fmt.zoom, width: `${794 / fmt.zoom}px` } : {}) } as React.CSSProperties}>
            {children}
          </div>
          {sign && <SignatureLayer state={sig} setState={setSig} />}
        </div>
      </div>
    </div>
    </div>
  );
}
