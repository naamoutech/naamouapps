"use client";
import { getPdfjs } from "@/lib/pdfjs";
import { useState } from "react";
import PdfScroll from "@/components/PdfScroll";

type Level = "leger" | "moyen" | "fort";
const LEVELS: Record<Level, { label: string; quality: number; maxSide: number; pdfScale: number }> = {
  leger: { label: "Légère (meilleure qualité)", quality: 0.8, maxSide: 2400, pdfScale: 1.6 },
  moyen: { label: "Moyenne (conseillée)", quality: 0.65, maxSide: 1600, pdfScale: 1.3 },
  fort: { label: "Forte (fichier le plus petit)", quality: 0.5, maxSide: 1200, pdfScale: 1.0 },
};

const size = (b: number) => (b > 1024 * 1024 ? `${(b / 1024 / 1024).toFixed(2)} Mo` : `${Math.round(b / 1024)} Ko`);

const canvasToBlob = (c: HTMLCanvasElement, q: number) =>
  new Promise<Blob>((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error("conversion"))), "image/jpeg", q));

async function compressImage(file: File, lv: (typeof LEVELS)[Level]) {
  const img = await createImageBitmap(file);
  const ratio = Math.min(1, lv.maxSide / Math.max(img.width, img.height));
  const c = document.createElement("canvas");
  c.width = Math.round(img.width * ratio);
  c.height = Math.round(img.height * ratio);
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.drawImage(img, 0, 0, c.width, c.height);
  return canvasToBlob(c, lv.quality);
}

async function compressPdf(file: File, lv: (typeof LEVELS)[Level], onProgress: (p: string) => void) {
  const pdfjs = await getPdfjs();
  const { PDFDocument } = await import("pdf-lib");
  const src = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise;
  const out = await PDFDocument.create();
  for (let i = 1; i <= src.numPages; i++) {
    onProgress(`Page ${i} sur ${src.numPages}…`);
    const page = await src.getPage(i);
    const base = page.getViewport({ scale: 1 });
    const vp = page.getViewport({ scale: lv.pdfScale });
    const c = document.createElement("canvas");
    c.width = Math.round(vp.width);
    c.height = Math.round(vp.height);
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, c.width, c.height);
    await page.render({ canvasContext: ctx, viewport: vp }).promise;
    const jpg = await out.embedJpg(await (await canvasToBlob(c, lv.quality)).arrayBuffer());
    out.addPage([base.width, base.height]).drawImage(jpg, { x: 0, y: 0, width: base.width, height: base.height });
  }
  return new Blob([new Uint8Array(await out.save())], { type: "application/pdf" });
}

export default function Compress() {
  const [file, setFile] = useState<File | null>(null);
  const [level, setLevel] = useState<Level>("moyen");
  const [busy, setBusy] = useState("");
  const [result, setResult] = useState<{ url: string; name: string; size: number } | null>(null);
  const [error, setError] = useState("");

  const run = async () => {
    if (!file) return;
    setError(""); setResult(null);
    try {
      const isPdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
      setBusy("Compression en cours…");
      const blob = isPdf ? await compressPdf(file, LEVELS[level], setBusy) : await compressImage(file, LEVELS[level]);
      const base = file.name.replace(/\.[^.]+$/, "");
      setResult({ url: URL.createObjectURL(blob), name: `${base}-compresse.${isPdf ? "pdf" : "jpg"}`, size: blob.size });
    } catch {
      setError("Impossible de compresser ce fichier. Essayez une photo (JPG, PNG) ou un PDF non protégé.");
    } finally {
      setBusy("");
    }
  };

  return (
    <div className="space-y-6">
      <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-line bg-paper px-6 py-10 text-center hover:border-brand">
        <span className="text-4xl">📂</span>
        <span className="mt-2 font-semibold">{file ? file.name : "Choisir une photo ou un PDF"}</span>
        <span className="mt-1 text-sm text-muted">{file ? `Taille actuelle : ${size(file.size)}` : "JPG, PNG, WEBP ou PDF"}</span>
        <input type="file" accept="image/*,application/pdf" className="hidden"
          onChange={(e) => { setFile(e.target.files?.[0] ?? null); setResult(null); setError(""); }} />
      </label>

      {file && (file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf")) && (
        <div><p className="label">Aperçu du document</p><PdfScroll files={[file]} /></div>
      )}

      <div>
        <p className="label">Niveau de compression</p>
        <div className="grid gap-2 sm:grid-cols-3">
          {(Object.keys(LEVELS) as Level[]).map((k) => (
            <button key={k} onClick={() => setLevel(k)}
              className={`rounded-lg border px-3 py-2.5 text-sm font-medium ${level === k ? "border-brand bg-brand-soft text-brand-dark" : "border-line bg-white"}`}>
              {LEVELS[k].label}
            </button>
          ))}
        </div>
      </div>

      <button className="btn w-full sm:w-auto" disabled={!file || !!busy} onClick={run}>{busy || "Compresser"}</button>

      {error && <p className="rounded-lg bg-red-50 p-3 text-red-700">{error}</p>}
      {result && file && (
        <div className="flex flex-col items-start gap-3 rounded-xl bg-brand-soft p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-semibold">{size(file.size)} → {size(result.size)}
              {result.size < file.size && <span className="ml-2 text-brand-dark">(−{Math.round((1 - result.size / file.size) * 100)} %)</span>}
            </p>
            {result.size >= file.size && <p className="text-sm text-muted">Ce fichier est déjà léger. Essayez le niveau « Forte ».</p>}
          </div>
          <a href={result.url} download={result.name} className="btn">Télécharger</a>
        </div>
      )}
      <p className="text-xs text-muted">🔒 Le fichier est traité dans votre appareil. Rien n'est envoyé sur internet.
        Pour un PDF, le texte devient une image : idéal pour les documents scannés.</p>
    </div>
  );
}
