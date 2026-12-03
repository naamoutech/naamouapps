"use client";
import { useState } from "react";
import { download } from "@/lib/format";

const A4 = [595.28, 841.89];

async function toJpeg(file: File) {
  const img = await createImageBitmap(file);
  const max = 2000, ratio = Math.min(1, max / Math.max(img.width, img.height));
  const c = document.createElement("canvas");
  c.width = Math.round(img.width * ratio); c.height = Math.round(img.height * ratio);
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, c.width, c.height);
  ctx.drawImage(img, 0, 0, c.width, c.height);
  const blob = await new Promise<Blob>((res, rej) => c.toBlob((b) => (b ? res(b) : rej()), "image/jpeg", 0.8));
  return { bytes: await blob.arrayBuffer(), w: c.width, h: c.height };
}

export default function ImagesToPdf() {
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const run = async () => {
    setBusy(true); setError("");
    try {
      const { PDFDocument } = await import("pdf-lib");
      const out = await PDFDocument.create();
      for (const f of files) {
        const { bytes, w, h } = await toJpeg(f);
        const img = await out.embedJpg(bytes);
        const [pw, ph] = w > h ? [A4[1], A4[0]] : A4;
        const margin = 24, s = Math.min((pw - 2 * margin) / w, (ph - 2 * margin) / h);
        out.addPage([pw, ph]).drawImage(img, { x: (pw - w * s) / 2, y: (ph - h * s) / 2, width: w * s, height: h * s });
      }
      download(new Blob([new Uint8Array(await out.save())], { type: "application/pdf" }), "photos.pdf");
    } catch {
      setError("Une des images n'a pas pu être lue. Utilisez des photos JPG ou PNG.");
    } finally { setBusy(false); }
  };

  return (
    <div className="space-y-5">
      <label className="flex cursor-pointer flex-col items-center rounded-xl border-2 border-dashed border-line bg-paper px-6 py-8 text-center hover:border-brand">
        <span className="text-4xl">🖨️</span>
        <span className="mt-2 font-semibold">Ajouter des photos</span>
        <span className="text-sm text-muted">Une page A4 par photo, dans l'ordre choisi</span>
        <input type="file" accept="image/*" multiple className="hidden"
          onChange={(e) => { setFiles([...files, ...Array.from(e.target.files || [])]); e.target.value = ""; }} />
      </label>
      {files.length > 0 && (
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">
          {files.map((f, i) => (
            <div key={i} className="relative overflow-hidden rounded-lg border border-line bg-white">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={URL.createObjectURL(f)} alt={f.name} className="aspect-[3/4] w-full object-cover" />
              <span className="absolute left-1 top-1 rounded bg-brand px-1.5 text-xs font-semibold text-white">{i + 1}</span>
              <button onClick={() => setFiles(files.filter((_, k) => k !== i))} className="absolute right-1 top-1 rounded bg-white/90 px-1.5 text-sm" aria-label="Retirer">✕</button>
            </div>
          ))}
        </div>
      )}
      <button className="btn" disabled={!files.length || busy} onClick={run}>{busy ? "Création du PDF…" : "Créer le PDF"}</button>
      {error && <p className="rounded-lg bg-red-50 p-3 text-red-700">{error}</p>}
      <p className="text-xs text-muted">🔒 Les photos restent dans votre appareil.</p>
    </div>
  );
}
