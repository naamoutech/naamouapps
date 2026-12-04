"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { getPdfjs } from "@/lib/pdfjs";

// Aperçu scrollable d'un ou plusieurs PDF : toutes les pages, à consulter en défilant.
// Optionnel : pages cliquables (sélection) pour les outils comme « Extraire des pages ».
interface PageT { key: string; url: string; pageIdx: number; label: number }
export default function PdfScroll({ files, selected, onToggle, height = "24rem" }: { files: (File | null)[]; selected?: Set<number>; onToggle?: (pageIdx: number) => void; height?: string }) {
  const sig = useMemo(() => files.map((f) => f ? `${f.name}:${f.size}` : "").join("|"), [files]);
  const filesRef = useRef(files); filesRef.current = files;
  const [pages, setPages] = useState<PageT[]>([]);
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);
  const token = useRef(0);

  useEffect(() => {
    const list = filesRef.current.filter(Boolean) as File[];
    const my = ++token.current;
    setPages([]); setErr(""); setLoading(list.length > 0);
    if (list.length === 0) return;
    (async () => {
      try {
        const pdfjs = await getPdfjs();
        let label = 0;
        for (let fi = 0; fi < list.length; fi++) {
          const doc = await pdfjs.getDocument({ data: await list[fi].arrayBuffer() }).promise;
          for (let p = 1; p <= doc.numPages; p++) {
            if (my !== token.current) return;
            const page = await doc.getPage(p);
            const vp1 = page.getViewport({ scale: 1 });
            const vp = page.getViewport({ scale: Math.min(1.3, 340 / vp1.width) });
            const c = document.createElement("canvas"); c.width = Math.round(vp.width); c.height = Math.round(vp.height);
            const ctx = c.getContext("2d")!; ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, c.width, c.height);
            await page.render({ canvasContext: ctx, viewport: vp }).promise;
            label++;
            const pageIdx = list.length === 1 ? p - 1 : label - 1;
            setPages((prev) => [...prev, { key: `${fi}-${p}`, url: c.toDataURL("image/jpeg", 0.8), pageIdx, label }]);
            if (label >= 200) { setLoading(false); return; }
          }
        }
        if (my === token.current) setLoading(false);
      } catch { if (my === token.current) { setErr("Aperçu indisponible pour ce fichier."); setLoading(false); } }
    })();
    return () => { token.current++; };
  }, [sig]);

  return (
    <div className="overflow-y-auto rounded-xl border border-line bg-paper p-2" style={{ maxHeight: height }}>
      {err && <p className="py-6 text-center text-sm text-red-600">{err}</p>}
      {!err && pages.length === 0 && loading && <p className="py-6 text-center text-sm text-muted">Chargement de l&apos;aperçu…</p>}
      {!err && pages.length === 0 && !loading && <p className="py-6 text-center text-sm text-muted">L&apos;aperçu des pages s&apos;affichera ici.</p>}
      <div className="flex flex-col items-center gap-2">
        {pages.map((pg) => {
          const sel = selected?.has(pg.pageIdx);
          return (
            <div key={pg.key} onClick={onToggle ? () => onToggle(pg.pageIdx) : undefined}
              className={`relative ${onToggle ? "cursor-pointer" : ""}`} title={onToggle ? "Cliquer pour (dé)sélectionner" : undefined}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={pg.url} alt={`Page ${pg.label}`} className={`block w-auto rounded border ${sel ? "border-brand ring-2 ring-brand" : "border-line"}`} style={{ maxWidth: "100%" }} />
              <span className="absolute left-1 top-1 rounded bg-black/60 px-1.5 py-0.5 text-[11px] font-medium text-white">{pg.label}</span>
              {sel && <span className="absolute right-1 top-1 rounded-full bg-brand px-1.5 py-0.5 text-[11px] font-bold text-white">✓</span>}
            </div>
          );
        })}
      </div>
      {loading && pages.length > 0 && <p className="pt-2 text-center text-xs text-muted">Chargement des pages…</p>}
    </div>
  );
}
