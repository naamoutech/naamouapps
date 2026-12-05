"use client";
import { useState } from "react";
import { getPdfjs } from "@/lib/pdfjs";
import { buildDocx } from "@/lib/docx";

const size = (b: number) => (b > 1024 * 1024 ? `${(b / 1024 / 1024).toFixed(2)} Mo` : `${Math.round(b / 1024)} Ko`);

// Extrait les lignes d'une page en regroupant les morceaux de texte par position verticale.
function pageLines(items: { str: string; transform: number[]; hasEOL?: boolean }[]): string[] {
  const out: string[] = [];
  let lastY: number | null = null, line = "";
  for (const it of items) {
    const y = Math.round(it.transform[5]);
    if (lastY !== null && Math.abs(y - lastY) > 3) {
      out.push(line.replace(/\s+$/, ""));
      line = "";
      if (lastY - y > 30) out.push(""); // saut de paragraphe pour un grand écart
    }
    line += it.str;
    lastY = y;
    if (it.hasEOL) { out.push(line.replace(/\s+$/, "")); line = ""; }
  }
  if (line.trim()) out.push(line.replace(/\s+$/, ""));
  return out;
}

export default function PdfToWord() {
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [result, setResult] = useState<{ url: string; name: string; size: number; empty: boolean } | null>(null);

  const reset = () => { setResult(null); setErr(""); };

  const convert = async () => {
    if (!file) return;
    setBusy(true); setErr(""); setResult(null);
    try {
      const pdfjs = await getPdfjs();
      const doc = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise;
      const pages: string[][] = [];
      let total = 0;
      for (let i = 1; i <= doc.numPages; i++) {
        const content = await (await doc.getPage(i)).getTextContent();
        const lines = pageLines(content.items as { str: string; transform: number[]; hasEOL?: boolean }[]);
        total += lines.join("").trim().length;
        pages.push(lines);
      }
      const blob = await buildDocx(pages);
      const base = file.name.replace(/\.pdf$/i, "") || "document";
      setResult({ url: URL.createObjectURL(blob), name: `${base}.docx`, size: blob.size, empty: total === 0 });
    } catch (e) {
      setErr("Conversion impossible. Vérifiez que le fichier est bien un PDF.");
      console.warn(e);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted">
        Convertit un PDF en document Word (.docx) éditable, directement dans votre navigateur — rien n&apos;est envoyé en ligne.
        Le texte est récupéré et réécrit en paragraphes. Un PDF <b>scanné</b> (image) ne contient pas de texte : utilisez un PDF avec du texte sélectionnable.
      </p>

      <label className="block">
        <span className="label">Fichier PDF</span>
        <input type="file" accept="application/pdf,.pdf" className="field"
          onChange={(e) => { setFile(e.target.files?.[0] || null); reset(); }} />
      </label>

      {file && (
        <p className="text-sm text-muted">Sélectionné : <b>{file.name}</b> ({size(file.size)})</p>
      )}

      <button className="btn" disabled={!file || busy} onClick={convert}>
        {busy ? "Conversion…" : "Convertir en Word"}
      </button>

      {err && <p className="text-sm text-red-600">{err}</p>}

      {result && (
        <div className="rounded-xl border border-line bg-paper p-4">
          {result.empty ? (
            <p className="mb-2 text-sm text-amber-700">Aucun texte détecté : ce PDF est probablement scanné (image). Le fichier Word a été créé mais sera vide.</p>
          ) : (
            <p className="mb-2 text-sm text-green-700">Fichier Word prêt ({size(result.size)}).</p>
          )}
          <a href={result.url} download={result.name} className="btn">Télécharger {result.name}</a>
        </div>
      )}
    </div>
  );
}
