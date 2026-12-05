"use client";
import { useState } from "react";
import { getPdfjs } from "@/lib/pdfjs";
import { buildDocx } from "@/lib/docx";
import { API_BASE } from "@/lib/api";

const size = (b: number) => (b > 1024 * 1024 ? `${(b / 1024 / 1024).toFixed(2)} Mo` : `${Math.round(b / 1024)} Ko`);

const toBase64 = (file: File) =>
  new Promise<string>((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(String(r.result).split(",")[1] || "");
    r.onerror = () => rej(new Error("lecture"));
    r.readAsDataURL(file);
  });

function b64ToBlob(b64: string, type: string) {
  const bin = atob(b64);
  const arr = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
  return new Blob([arr], { type });
}

// Secours hors-ligne : extrait le texte brut (sans mise en forme) si le serveur est indisponible.
function pageLines(items: { str: string; transform: number[]; hasEOL?: boolean }[]): string[] {
  const out: string[] = [];
  let lastY: number | null = null, line = "";
  for (const it of items) {
    const y = Math.round(it.transform[5]);
    if (lastY !== null && Math.abs(y - lastY) > 3) { out.push(line.replace(/\s+$/, "")); line = ""; if (lastY - y > 30) out.push(""); }
    line += it.str; lastY = y;
    if (it.hasEOL) { out.push(line.replace(/\s+$/, "")); line = ""; }
  }
  if (line.trim()) out.push(line.replace(/\s+$/, ""));
  return out;
}

export default function PdfToWord() {
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [result, setResult] = useState<{ url: string; name: string; size: number; mode: "fidele" | "texte" } | null>(null);

  const reset = () => { setResult(null); setErr(""); };

  // Conversion fidèle (serveur) : conserve la mise en forme, les tableaux, les images et les positions.
  const convert = async () => {
    if (!file) return;
    setBusy(true); setErr(""); setResult(null);
    try {
      const pdf = await toBase64(file);
      const r = await fetch(API_BASE + "/convert/pdf-to-word", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pdf, name: file.name }),
      });
      if (!r.ok) {
        const d = await r.json().catch(() => ({}));
        throw new Error(d.error || "Conversion impossible.");
      }
      const d = await r.json();
      const blob = b64ToBlob(d.docx, "application/vnd.openxmlformats-officedocument.wordprocessingml.document");
      const base = file.name.replace(/\.pdf$/i, "") || "document";
      setResult({ url: URL.createObjectURL(blob), name: `${base}.docx`, size: blob.size, mode: "fidele" });
    } catch (e) {
      setErr((e as Error).message || "Conversion impossible.");
    } finally {
      setBusy(false);
    }
  };

  // Secours : texte seul, dans le navigateur (mise en forme non conservée).
  const convertText = async () => {
    if (!file) return;
    setBusy(true); setErr(""); setResult(null);
    try {
      const pdfjs = await getPdfjs();
      const doc = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise;
      const pages: string[][] = [];
      for (let i = 1; i <= doc.numPages; i++) {
        const content = await (await doc.getPage(i)).getTextContent();
        pages.push(pageLines(content.items as { str: string; transform: number[]; hasEOL?: boolean }[]));
      }
      const blob = await buildDocx(pages);
      const base = file.name.replace(/\.pdf$/i, "") || "document";
      setResult({ url: URL.createObjectURL(blob), name: `${base}-texte.docx`, size: blob.size, mode: "texte" });
    } catch (e) {
      setErr("Conversion texte impossible. Vérifiez que le fichier est bien un PDF.");
      console.warn(e);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted">
        Convertit un PDF en document Word (.docx) <b>éditable</b> en <b>conservant la mise en forme</b> : texte, tableaux, images et positions sont préservés. Téléchargement seulement.
      </p>

      <label className="block">
        <span className="label">Fichier PDF</span>
        <input type="file" accept="application/pdf,.pdf" className="field"
          onChange={(e) => { setFile(e.target.files?.[0] || null); reset(); }} />
      </label>

      {file && <p className="text-sm text-muted">Sélectionné : <b>{file.name}</b> ({size(file.size)})</p>}

      <div className="flex flex-wrap gap-2">
        <button className="btn" disabled={!file || busy} onClick={convert}>
          {busy ? "Conversion…" : "Convertir en Word (mise en forme conservée)"}
        </button>
      </div>

      {err && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          <p>{err}</p>
          {file && !busy && (
            <button className="mt-2 font-semibold underline" onClick={convertText}>
              Essayer une conversion texte simple (hors ligne, sans mise en forme)
            </button>
          )}
        </div>
      )}

      {result && (
        <div className="rounded-xl border border-line bg-paper p-4">
          <p className="mb-2 text-sm text-green-700">
            {result.mode === "fidele"
              ? `Fichier Word prêt, mise en forme conservée (${size(result.size)}).`
              : `Fichier Word (texte seul, sans mise en forme) — ${size(result.size)}.`}
          </p>
          <a href={result.url} download={result.name} className="btn">Télécharger {result.name}</a>
        </div>
      )}
    </div>
  );
}
