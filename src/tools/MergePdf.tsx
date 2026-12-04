"use client";
import { useState } from "react";
import { download } from "@/lib/format";
import PdfScroll from "@/components/PdfScroll";

export default function MergePdf() {
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const move = (i: number, d: number) => {
    const next = [...files];
    const j = i + d;
    if (j < 0 || j >= next.length) return;
    [next[i], next[j]] = [next[j], next[i]];
    setFiles(next);
  };

  const run = async () => {
    setBusy(true); setError("");
    try {
      const { PDFDocument } = await import("pdf-lib");
      const out = await PDFDocument.create();
      for (const f of files) {
        const src = await PDFDocument.load(await f.arrayBuffer(), { ignoreEncryption: true });
        (await out.copyPages(src, src.getPageIndices())).forEach((p) => out.addPage(p));
      }
      download(new Blob([new Uint8Array(await out.save())], { type: "application/pdf" }), "documents-fusionnes.pdf");
    } catch {
      setError("Un des fichiers n'a pas pu être lu. Vérifiez qu'il s'agit bien d'un PDF non protégé.");
    } finally { setBusy(false); }
  };

  return (
    <div className="space-y-5">
      <label className="flex cursor-pointer flex-col items-center rounded-xl border-2 border-dashed border-line bg-paper px-6 py-8 text-center hover:border-brand">
        <span className="text-4xl">📚</span>
        <span className="mt-2 font-semibold">Ajouter des PDF</span>
        <span className="text-sm text-muted">Vous pouvez en choisir plusieurs à la fois</span>
        <input type="file" accept="application/pdf" multiple className="hidden"
          onChange={(e) => { setFiles([...files, ...Array.from(e.target.files || [])]); e.target.value = ""; }} />
      </label>
      {files.length > 0 && (
        <ol className="space-y-2">
          {files.map((f, i) => (
            <li key={i} className="flex items-center gap-3 rounded-lg border border-line bg-white px-3 py-2">
              <span className="w-6 text-center font-semibold text-brand">{i + 1}</span>
              <span className="flex-1 truncate">{f.name}</span>
              <button onClick={() => move(i, -1)} className="px-2 text-muted hover:text-brand" aria-label="Monter">↑</button>
              <button onClick={() => move(i, 1)} className="px-2 text-muted hover:text-brand" aria-label="Descendre">↓</button>
              <button onClick={() => setFiles(files.filter((_, k) => k !== i))} className="px-2 text-muted hover:text-red-600" aria-label="Retirer">✕</button>
            </li>
          ))}
        </ol>
      )}
      {files.length > 0 && (
        <div>
          <p className="label">Aperçu du document fusionné (dans l&apos;ordre ci-dessus)</p>
          <PdfScroll files={files} />
        </div>
      )}
      <button className="btn" disabled={files.length < 2 || busy} onClick={run}>{busy ? "Fusion en cours…" : `Fusionner ${files.length || ""} PDF`}</button>
      {error && <p className="rounded-lg bg-red-50 p-3 text-red-700">{error}</p>}
      <p className="text-xs text-muted">🔒 Les fichiers restent dans votre appareil.</p>
    </div>
  );
}
