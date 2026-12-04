"use client";
import { useState } from "react";
import { download } from "@/lib/format";
import PdfScroll from "@/components/PdfScroll";

// [0,2,4] -> "1, 3, 5" (regroupe les suites : "1-3, 5")
function compactRange(nums: number[]) {
  const s = [...new Set(nums)].sort((a, b) => a - b); const parts: string[] = []; let i = 0;
  while (i < s.length) { let j = i; while (j + 1 < s.length && s[j + 1] === s[j] + 1) j++; parts.push(i === j ? `${s[i] + 1}` : `${s[i] + 1}-${s[j] + 1}`); i = j + 1; }
  return parts.join(", ");
}

// "1-3, 5" -> [0,1,2,4]
function parseRange(s: string, max: number) {
  const out: number[] = [];
  for (const part of s.split(/[,;\s]+/).filter(Boolean)) {
    const m = part.match(/^(\d+)(?:-(\d+))?$/);
    if (!m) return null;
    const a = +m[1], b = m[2] ? +m[2] : a;
    if (a < 1 || b > max || a > b) return null;
    for (let i = a; i <= b; i++) if (!out.includes(i - 1)) out.push(i - 1);
  }
  return out.length ? out : null;
}

export default function SplitPdf() {
  const [file, setFile] = useState<File | null>(null);
  const [pages, setPages] = useState(0);
  const [range, setRange] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const pick = async (f: File | null) => {
    setFile(f); setError(""); setPages(0); setRange("");
    if (!f) return;
    try {
      const { PDFDocument } = await import("pdf-lib");
      const doc = await PDFDocument.load(await f.arrayBuffer(), { ignoreEncryption: true });
      setPages(doc.getPageCount());
    } catch { setError("Ce fichier n'a pas pu être lu."); }
  };

  const sel = parseRange(range, pages);
  const selSet = new Set(sel || []);
  const togglePage = (idx: number) => { const cur = new Set(parseRange(range, pages) || []); if (cur.has(idx)) cur.delete(idx); else cur.add(idx); setRange(compactRange([...cur])); };

  const run = async () => {
    if (!file || !sel) return;
    setBusy(true);
    try {
      const { PDFDocument } = await import("pdf-lib");
      const src = await PDFDocument.load(await file.arrayBuffer(), { ignoreEncryption: true });
      const out = await PDFDocument.create();
      (await out.copyPages(src, sel)).forEach((p) => out.addPage(p));
      download(new Blob([new Uint8Array(await out.save())], { type: "application/pdf" }), file.name.replace(/\.pdf$/i, "") + "-extrait.pdf");
    } catch { setError("L'extraction a échoué."); } finally { setBusy(false); }
  };

  return (
    <div className="space-y-5">
      <label className="flex cursor-pointer flex-col items-center rounded-xl border-2 border-dashed border-line bg-paper px-6 py-8 text-center hover:border-brand">
        <span className="text-4xl">✂️</span>
        <span className="mt-2 font-semibold">{file ? file.name : "Choisir un PDF"}</span>
        {pages > 0 && <span className="text-sm text-muted">{pages} page{pages > 1 ? "s" : ""}</span>}
        <input type="file" accept="application/pdf" className="hidden" onChange={(e) => pick(e.target.files?.[0] ?? null)} />
      </label>
      {pages > 0 && (
        <label className="block"><span className="label">Pages à garder (ex. 1-3, 5)</span>
          <input className="field" value={range} onChange={(e) => setRange(e.target.value)} placeholder={`1-${pages}`} />
          {range && !sel && <span className="mt-1 block text-sm text-red-600">Format invalide ou page hors limites (1 à {pages}).</span>}
          {sel && <span className="mt-1 block text-sm text-muted">{sel.length} page(s) sélectionnée(s).</span>}
        </label>
      )}
      {file && pages > 0 && (
        <div>
          <p className="label">Aperçu — cliquez une page pour la garder ou la retirer</p>
          <PdfScroll files={[file]} selected={selSet} onToggle={togglePage} />
        </div>
      )}
      <button className="btn" disabled={!sel || busy} onClick={run}>{busy ? "Extraction…" : "Extraire les pages"}</button>
      {error && <p className="rounded-lg bg-red-50 p-3 text-red-700">{error}</p>}
      <p className="text-xs text-muted">🔒 Le fichier reste dans votre appareil.</p>
    </div>
  );
}
