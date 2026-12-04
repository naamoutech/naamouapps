"use client";
import { useRef, useState } from "react";
import { download } from "@/lib/format";

// Convertisseur d'images : alléger, redimensionner, changer de format (JPG/PNG/WebP).
interface Item { name: string; src: string; w: number; h: number; size: number }
const fmtSize = (b: number) => (b > 1e6 ? (b / 1e6).toFixed(1) + " Mo" : Math.round(b / 1024) + " Ko");

export default function ImageConvert() {
  const [items, setItems] = useState<Item[]>([]);
  const [format, setFormat] = useState<"image/jpeg" | "image/png" | "image/webp">("image/jpeg");
  const [maxW, setMaxW] = useState(1600);
  const [quality, setQuality] = useState(80);
  const [out, setOut] = useState<{ name: string; url: string; size: number }[]>([]);
  const [busy, setBusy] = useState(false);
  const inp = useRef<HTMLInputElement>(null);

  const onFiles = async (files: FileList | null) => {
    if (!files) return; const arr: Item[] = [];
    for (const f of Array.from(files)) {
      if (!f.type.startsWith("image/")) continue;
      const src = await new Promise<string>((r) => { const rd = new FileReader(); rd.onload = () => r(rd.result as string); rd.readAsDataURL(f); });
      const dim = await new Promise<{ w: number; h: number }>((r) => { const i = new Image(); i.onload = () => r({ w: i.width, h: i.height }); i.src = src; });
      arr.push({ name: f.name.replace(/\.[^.]+$/, ""), src, w: dim.w, h: dim.h, size: f.size });
    }
    setItems(arr); setOut([]);
  };

  const convert = async () => {
    setBusy(true); const res: { name: string; url: string; size: number }[] = [];
    const ext = format === "image/png" ? "png" : format === "image/webp" ? "webp" : "jpg";
    for (const it of items) {
      const scale = it.w > maxW ? maxW / it.w : 1;
      const w = Math.round(it.w * scale), h = Math.round(it.h * scale);
      const c = document.createElement("canvas"); c.width = w; c.height = h;
      const g = c.getContext("2d")!; if (format === "image/jpeg") { g.fillStyle = "#fff"; g.fillRect(0, 0, w, h); }
      const img = await new Promise<HTMLImageElement>((r) => { const i = new Image(); i.onload = () => r(i); i.src = it.src; });
      g.drawImage(img, 0, 0, w, h);
      const url = c.toDataURL(format, quality / 100);
      const size = Math.round((url.length - url.indexOf(",") - 1) * 0.75);
      res.push({ name: `${it.name}.${ext}`, url, size });
    }
    setOut(res); setBusy(false);
  };

  const dl = (o: { name: string; url: string }) => { const [h, b] = o.url.split(","); const bin = atob(b); const a = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i); download(new Blob([a], { type: h.match(/:(.*?);/)![1] }), o.name); };
  const dlAll = async () => { if (out.length === 1) return dl(out[0]); const JSZip = (await import("jszip")).default; const z = new JSZip(); out.forEach((o) => { const b = atob(o.url.split(",")[1]); const a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); z.file(o.name, a); }); download(await z.generateAsync({ type: "blob" }), "images-converties.zip"); };

  return (
    <div>
      {items.length === 0 ? (
        <label className="block cursor-pointer rounded-2xl border-2 border-dashed border-line p-10 text-center">
          <p className="text-4xl">🖼️</p><p className="mt-2 font-semibold">Choisir des images</p>
          <p className="text-sm text-muted">JPG, PNG, WebP — plusieurs à la fois. Tout reste dans votre appareil.</p>
          <input ref={inp} type="file" accept="image/*" multiple className="hidden" onChange={(e) => onFiles(e.target.files)} />
        </label>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            <label><span className="label">Format</span><select className="field" value={format} onChange={(e) => setFormat(e.target.value as typeof format)}><option value="image/jpeg">JPG (photos, léger)</option><option value="image/png">PNG (transparence)</option><option value="image/webp">WebP (très léger)</option></select></label>
            <label><span className="label">Largeur max : {maxW} px</span><input type="range" min={400} max={4000} step={100} value={maxW} onChange={(e) => setMaxW(+e.target.value)} className="w-full accent-[#0a4aa3]" /></label>
            <label className={format === "image/png" ? "opacity-40" : ""}><span className="label">Qualité : {quality} %</span><input type="range" min={30} max={100} value={quality} disabled={format === "image/png"} onChange={(e) => setQuality(+e.target.value)} className="w-full accent-[#0a4aa3]" /></label>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <button className="btn" onClick={convert} disabled={busy}>{busy ? "Conversion…" : "Convertir"}</button>
            <label className="btn-ghost cursor-pointer">Autres images<input type="file" accept="image/*" multiple className="hidden" onChange={(e) => onFiles(e.target.files)} /></label>
            {out.length > 0 && <button className="btn-ghost" onClick={dlAll}>⬇ Tout télécharger{out.length > 1 ? " (zip)" : ""}</button>}
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((it, i) => (
              <div key={i} className="rounded-lg border border-line p-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={out[i]?.url || it.src} alt="" className="h-32 w-full rounded object-contain" />
                <p className="mt-1 truncate text-xs">{it.name}</p>
                <p className="text-xs text-muted">{it.w}×{it.h} · {fmtSize(it.size)}{out[i] && <> → <b className="text-green-700">{fmtSize(out[i].size)}</b></>}</p>
                {out[i] && <button className="mt-1 text-xs text-brand underline" onClick={() => dl(out[i])}>Télécharger</button>}
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
