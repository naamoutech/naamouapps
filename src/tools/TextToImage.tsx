"use client";
import { useEffect, useRef, useState } from "react";
import { load, save } from "@/lib/storage";

const THEMES = [
  { bg: "#ffffff", fg: "#111111", label: "Blanc" },
  { bg: "#111111", fg: "#ffffff", label: "Noir" },
  { bg: "#f5f0e6", fg: "#2b2b2b", label: "Crème" },
  { bg: "#0a4aa3", fg: "#ffffff", label: "Bleu" },
  { bg: "#fe8a02", fg: "#ffffff", label: "Orange" },
  { bg: "#14532d", fg: "#ffffff", label: "Vert" },
];
const FONTS = [
  ["Moderne", 'system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif'],
  ["Classique", 'Georgia, "Times New Roman", serif'],
  ["Manuscrit", '"Segoe Print", "Comic Sans MS", "Bradley Hand", cursive'],
  ["Machine", '"Courier New", Courier, monospace'],
  ["Impact", 'Impact, "Arial Black", "Helvetica Neue", sans-serif'],
] as const;
const FORMATS = [
  ["Auto", 0], ["Carré 1:1", 1], ["Publication 4:5", 1.25], ["Statut 9:16", 16 / 9], ["Paysage 16:9", 9 / 16],
] as const;
type Align = "left" | "center" | "right";
type VAlign = "top" | "middle" | "bottom";
interface Opts { bg: string; fg: string; size: number; font: number; bold: boolean; italic: boolean; align: Align; valign: VAlign; format: number; lh: number; pad: number; sigAlign: Align }
const DEF: Opts = { bg: "#ffffff", fg: "#111111", size: 44, font: 0, bold: false, italic: false, align: "left", valign: "top", format: 0, lh: 1.45, pad: 90, sigAlign: "left" };

function wrap(ctx: CanvasRenderingContext2D, text: string, max: number) {
  const lines: string[] = [];
  for (const para of text.split("\n")) {
    if (!para.trim()) { lines.push(""); continue; }
    let line = "";
    for (const word of para.trim().split(/\s+/)) {
      const test = line ? `${line} ${word}` : word;
      if (ctx.measureText(test).width > max && line) { lines.push(line); line = word; } else line = test;
    }
    lines.push(line);
  }
  return lines;
}

const Seg = <T extends string | number>({ value, set, items }: { value: T; set: (v: T) => void; items: readonly (readonly [string, T])[] }) => (
  <div className="flex flex-wrap gap-1 rounded-lg bg-paper p-1">
    {items.map(([l, v]) => <button key={l} onClick={() => set(v)} className={`flex-1 whitespace-nowrap rounded-md px-2.5 py-1.5 text-sm font-medium ${value === v ? "bg-white text-brand shadow-sm" : "text-muted"}`}>{l}</button>)}
  </div>
);

export default function TextToImage() {
  const [text, setText] = useState("");
  const [signature, setSignature] = useState("");
  const [o, setO] = useState<Opts>(DEF);
  const ref = useRef<HTMLCanvasElement>(null);
  const [url, setUrl] = useState("");
  const up = (p: Partial<Opts>) => setO((x) => { const n = { ...x, ...p }; save("texte-image", n); return n; });

  useEffect(() => { setO({ ...DEF, ...load<Partial<Opts>>("texte-image", {}) }); }, []);

  useEffect(() => {
    const c = ref.current; if (!c) return;
    const ctx = c.getContext("2d")!;
    const W = 1080, pad = o.pad, lh = o.size * o.lh;
    const font = `${o.italic ? "italic " : ""}${o.bold ? "700 " : "400 "}${o.size}px ${FONTS[o.font][1]}`;
    ctx.font = font;
    const lines = wrap(ctx, text || "Votre texte apparaîtra ici.", W - pad * 2);
    const sigH = signature ? o.size * 1.6 : 0;
    const contentH = lines.length * lh + sigH;
    const H = o.format ? Math.round(W * o.format) : Math.max(600, pad * 2 + contentH);
    c.width = W; c.height = H;
    ctx.fillStyle = o.bg; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = o.fg; ctx.font = font; ctx.textBaseline = "top";
    // Si le texte dépasse le format choisi, il est réduit pour tenir
    const avail = H - pad * 2, k = contentH > avail ? avail / contentH : 1;
    if (k < 1) { ctx.font = `${o.italic ? "italic " : ""}${o.bold ? "700 " : "400 "}${o.size * k}px ${FONTS[o.font][1]}`; }
    const L = lh * k, total = lines.length * L + sigH * k;
    const y0 = o.valign === "top" ? pad : o.valign === "middle" ? (H - total) / 2 : H - pad - total;
    const x = o.align === "left" ? pad : o.align === "center" ? W / 2 : W - pad;
    ctx.textAlign = o.align;
    lines.forEach((l, i) => ctx.fillText(l, x, y0 + i * L));
    if (signature) {
      ctx.globalAlpha = 0.65; ctx.textAlign = o.sigAlign;
      ctx.font = `${o.italic ? "italic " : ""}${Math.round(o.size * 0.6 * k)}px ${FONTS[o.font][1]}`;
      const sx = o.sigAlign === "left" ? pad : o.sigAlign === "center" ? W / 2 : W - pad;
      ctx.fillText(`— ${signature}`, sx, y0 + lines.length * L + o.size * 0.6 * k);
      ctx.globalAlpha = 1;
    }
    setUrl(text ? c.toDataURL("image/png") : "");
  }, [text, signature, o]);

  const share = async () => {
    if (!url) return;
    const blob = await (await fetch(url)).blob();
    const file = new File([blob], "texte.png", { type: "image/png" });
    if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file] }).catch(() => {});
    else { const a = document.createElement("a"); a.href = url; a.download = "texte.png"; a.click(); }
  };

  return (
    <div className="grid gap-8 lg:grid-cols-2">
      <div className="space-y-4">
        <label className="block">
          <span className="label">Votre texte</span>
          <textarea className="field min-h-44" value={text} onChange={(e) => setText(e.target.value)} placeholder="Collez ou écrivez votre texte ici…" autoFocus />
        </label>

        <div>
          <p className="label">Fond et couleurs</p>
          <div className="flex flex-wrap items-center gap-2">
            {THEMES.map((t) => (
              <button key={t.label} onClick={() => up({ bg: t.bg, fg: t.fg })} title={t.label}
                className={`h-9 rounded-lg border px-3 text-sm font-medium ${o.bg === t.bg && o.fg === t.fg ? "border-brand ring-2 ring-brand/30" : "border-line"}`} style={{ background: t.bg, color: t.fg }}>{t.label}</button>
            ))}
            <label className="flex items-center gap-1.5 text-sm">Fond <input type="color" value={o.bg} onChange={(e) => up({ bg: e.target.value })} className="h-9 w-11 rounded border border-line" /></label>
            <label className="flex items-center gap-1.5 text-sm">Texte <input type="color" value={o.fg} onChange={(e) => up({ fg: e.target.value })} className="h-9 w-11 rounded border border-line" /></label>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div><p className="label">Alignement</p><Seg value={o.align} set={(v) => up({ align: v })} items={[["⬅ Gauche", "left"], ["↔ Centre", "center"], ["Droite ➡", "right"]] as const} /></div>
          <div><p className="label">Position verticale</p><Seg value={o.valign} set={(v) => up({ valign: v })} items={[["Haut", "top"], ["Milieu", "middle"], ["Bas", "bottom"]] as const} /></div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <label><span className="label">Police</span>
            <select className="field" value={o.font} onChange={(e) => up({ font: +e.target.value })}>
              {FONTS.map(([l, f], i) => <option key={l} value={i} style={{ fontFamily: f }}>{l}</option>)}
            </select></label>
          <div><p className="label">Style</p>
            <div className="flex gap-2">
              <button onClick={() => up({ bold: !o.bold })} className={`flex-1 rounded-lg border py-2 font-bold ${o.bold ? "border-brand bg-brand-soft text-brand" : "border-line"}`}>Gras</button>
              <button onClick={() => up({ italic: !o.italic })} className={`flex-1 rounded-lg border py-2 italic ${o.italic ? "border-brand bg-brand-soft text-brand" : "border-line"}`}>Italique</button>
            </div></div>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <label><span className="label">Taille : {o.size}</span><input type="range" min={24} max={110} value={o.size} onChange={(e) => up({ size: +e.target.value })} className="w-full accent-[#0a4aa3]" /></label>
          <label><span className="label">Interligne : {o.lh.toFixed(1)}</span><input type="range" min={1} max={2.2} step={0.1} value={o.lh} onChange={(e) => up({ lh: +e.target.value })} className="w-full accent-[#0a4aa3]" /></label>
          <label><span className="label">Marges : {o.pad}</span><input type="range" min={30} max={200} step={10} value={o.pad} onChange={(e) => up({ pad: +e.target.value })} className="w-full accent-[#0a4aa3]" /></label>
        </div>

        <div><p className="label">Format de l&apos;image</p><Seg value={o.format} set={(v) => up({ format: v })} items={FORMATS} /></div>

        <div className="grid gap-4 sm:grid-cols-[1fr_auto]">
          <label className="block"><span className="label">Signature (facultatif)</span>
            <input className="field" value={signature} onChange={(e) => setSignature(e.target.value)} placeholder="Votre nom ou votre boutique" /></label>
          {signature && <div><p className="label">Position</p><Seg value={o.sigAlign} set={(v) => up({ sigAlign: v })} items={[["⬅", "left"], ["↔", "center"], ["➡", "right"]] as const} /></div>}
        </div>
        <button className="text-sm text-muted underline" onClick={() => up(DEF)}>Réinitialiser la mise en forme</button>
      </div>
      <div className="flex flex-col items-center rounded-xl bg-paper p-4">
        <canvas ref={ref} className="h-auto max-h-[70vh] w-auto max-w-full rounded-lg border border-line shadow-sm" />
        <div className="mt-4 flex gap-3">
          <button className="btn" disabled={!url} onClick={share}>Partager</button>
          <a className={`btn-ghost ${url ? "" : "pointer-events-none opacity-50"}`} href={url || undefined} download="texte-naamouapps.png">Télécharger</a>
        </div>
      </div>
    </div>
  );
}
