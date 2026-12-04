"use client";
import { useEffect, useRef, useState } from "react";
import { load, save } from "@/lib/storage";
import { download } from "@/lib/format";
import { getPdfjs } from "@/lib/pdfjs";

// Signature électronique : importer un PDF, poser une ou plusieurs signatures
// (dessinées ou importées), un nom et une date, puis exporter le PDF signé.
// Tout se passe dans le navigateur ; aucun document n'est envoyé sur un serveur.

type Kind = "sig" | "text" | "date" | "initials";
interface El { id: string; page: number; kind: Kind; x: number; y: number; w: number; img?: string; text?: string; aspect?: number }
interface Page { url: string; wPt: number; hPt: number }

const uid = () => Math.random().toString(36).slice(2, 9);
const todayLabel = () => { const d = new Date(), M = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"]; return `${d.getDate() === 1 ? "1er" : d.getDate()} ${M[d.getMonth()]} ${d.getFullYear()}`; };

// Rend un fichier image en PNG avec fond blanc transparent (pour une signature photographiée)
function imageToTransparentPng(file: File): Promise<{ url: string; aspect: number }> {
  return new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement("canvas"); c.width = img.width; c.height = img.height;
      const g = c.getContext("2d")!; g.drawImage(img, 0, 0);
      const d = g.getImageData(0, 0, c.width, c.height); const p = d.data;
      for (let i = 0; i < p.length; i += 4) { const m = Math.min(p[i], p[i + 1], p[i + 2]); if (m > 210) p[i + 3] = Math.max(0, p[i + 3] - (m - 150) * 2); }
      g.putImageData(d, 0, 0);
      res({ url: c.toDataURL("image/png"), aspect: img.height / img.width });
    };
    img.onerror = rej; img.src = URL.createObjectURL(file);
  });
}

// Pad de dessin de signature
function Pad({ onDone, onClose }: { onDone: (url: string, aspect: number) => void; onClose: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [empty, setEmpty] = useState(true);
  const [color, setColor] = useState("#0a3b7a");
  useEffect(() => { const c = ref.current!; const g = c.getContext("2d")!; g.lineCap = "round"; g.lineJoin = "round"; }, []);
  const pos = (e: React.PointerEvent) => { const r = ref.current!.getBoundingClientRect(); return { x: (e.clientX - r.left) * (ref.current!.width / r.width), y: (e.clientY - r.top) * (ref.current!.height / r.height) }; };
  let drawing = false, last = { x: 0, y: 0 };
  const trim = (c: HTMLCanvasElement) => {
    const g = c.getContext("2d")!, d = g.getImageData(0, 0, c.width, c.height).data;
    let x0 = c.width, y0 = c.height, x1 = 0, y1 = 0, found = false;
    for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (d[(y * c.width + x) * 4 + 3] > 10) { found = true; x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
    if (!found) return { url: "", aspect: 0.4 };
    const pad = 12, w = x1 - x0 + pad * 2, h = y1 - y0 + pad * 2;
    const o = document.createElement("canvas"); o.width = w; o.height = h;
    o.getContext("2d")!.drawImage(c, x0 - pad, y0 - pad, w, h, 0, 0, w, h);
    return { url: o.toDataURL("image/png"), aspect: h / w };
  };
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/50 p-4" onClick={onClose}>
      <div className="w-full max-w-lg rounded-2xl bg-white p-4 shadow-xl" onClick={(e) => e.stopPropagation()}>
        <p className="mb-2 font-semibold">Signez avec le doigt ou la souris</p>
        <canvas ref={ref} width={600} height={240} className="w-full touch-none rounded-lg border-2 border-dashed border-line bg-white"
          onPointerDown={(e) => { drawing = true; last = pos(e); (e.target as Element).setPointerCapture(e.pointerId); }}
          onPointerMove={(e) => { if (!drawing) return; const g = ref.current!.getContext("2d")!; const p = pos(e); g.strokeStyle = color; g.lineWidth = 3.2; g.beginPath(); g.moveTo(last.x, last.y); g.lineTo(p.x, p.y); g.stroke(); last = p; setEmpty(false); }}
          onPointerUp={() => { drawing = false; }} />
        <div className="mt-3 flex items-center justify-between">
          <div className="flex gap-2">{["#0a3b7a", "#111111", "#1d4ed8"].map((c) => <button key={c} onClick={() => setColor(c)} className={`h-7 w-7 rounded-full border-2 ${color === c ? "border-brand" : "border-line"}`} style={{ background: c }} />)}</div>
          <div className="flex gap-2">
            <button className="btn-ghost px-3 py-1.5 text-sm" onClick={() => { const g = ref.current!.getContext("2d")!; g.clearRect(0, 0, 600, 240); setEmpty(true); }}>Effacer</button>
            <button className="btn px-3 py-1.5 text-sm" disabled={empty} onClick={() => { const r = trim(ref.current!); if (r.url) onDone(r.url, r.aspect); }}>Valider</button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function SignPdf() {
  const [pages, setPages] = useState<Page[]>([]);
  const [name, setName] = useState("");
  const [fileName, setFileName] = useState("");
  const bytesRef = useRef<ArrayBuffer | null>(null);
  const [els, setEls] = useState<El[]>([]);
  const [sel, setSel] = useState<string | null>(null);
  const [sig, setSig] = useState("");
  const [sigAspect, setSigAspect] = useState(0.4);
  const [pad, setPad] = useState(false);
  const [busy, setBusy] = useState("");
  const [page1Ref, setPage1Ref] = useState(0); // page sur laquelle déposer

  useEffect(() => { setName(load("signature-nom", "")); const s = load("signature-image", ""); if (s) setSig(s); }, []);

  const openPdf = async (file: File) => {
    setBusy("Ouverture du document…"); setEls([]); setPages([]); setFileName(file.name.replace(/\.pdf$/i, ""));
    try {
      const buf = await file.arrayBuffer(); bytesRef.current = buf.slice(0);
      const pdfjs = await getPdfjs();
      const doc = await pdfjs.getDocument({ data: buf.slice(0) }).promise;
      const out: Page[] = [];
      for (let i = 1; i <= doc.numPages; i++) {
        const pg = await doc.getPage(i); const vp1 = pg.getViewport({ scale: 1 });
        const scale = Math.min(2, 1400 / vp1.width); const vp = pg.getViewport({ scale });
        const c = document.createElement("canvas"); c.width = vp.width; c.height = vp.height;
        await pg.render({ canvasContext: c.getContext("2d")!, viewport: vp }).promise;
        out.push({ url: c.toDataURL("image/jpeg", 0.85), wPt: vp1.width, hPt: vp1.height });
      }
      setPages(out);
    } catch (err) { setBusy(`Ce PDF n'a pas pu être ouvert (${err instanceof Error ? err.message : "erreur"}). S'il est protégé par mot de passe, retirez-le d'abord.`); return; }
    setBusy("");
  };

  const addEl = (kind: Kind) => {
    if (!pages.length) return;
    if ((kind === "sig") && !sig) { setPad(true); return; }
    const el: El = { id: uid(), page: page1Ref, kind, x: 0.3, y: 0.4, w: kind === "sig" ? 0.28 : kind === "initials" ? 0.12 : 0.34,
      img: kind === "sig" ? sig : undefined, aspect: kind === "sig" ? sigAspect : undefined,
      text: kind === "text" ? (name || "Votre nom") : kind === "initials" ? (name ? name.split(/\s+/).map((w) => w[0]).join("").toUpperCase() : "") : kind === "date" ? `Signé le ${todayLabel()}` : undefined };
    setEls((e) => [...e, el]); setSel(el.id);
  };

  const upEl = (id: string, p: Partial<El>) => setEls((e) => e.map((x) => (x.id === id ? { ...x, ...p } : x)));
  const delEl = (id: string) => { setEls((e) => e.filter((x) => x.id !== id)); setSel(null); };

  const exportPdf = async () => {
    if (!bytesRef.current || !els.length) return;
    setBusy("Création du PDF signé…");
    try {
      const { PDFDocument, StandardFonts, rgb } = await import("pdf-lib");
      const doc = await PDFDocument.load(bytesRef.current.slice(0), { ignoreEncryption: true });
      const font = await doc.embedFont(StandardFonts.Helvetica);
      const pgs = doc.getPages();
      for (const el of els) {
        const pg = pgs[el.page]; if (!pg) continue;
        const { width: pw, height: ph } = pg.getSize();
        if ((el.kind === "sig") && el.img) {
          const png = await doc.embedPng(el.img);
          const w = el.w * pw, h = w * (el.aspect || png.height / png.width);
          pg.drawImage(png, { x: el.x * pw, y: ph - el.y * ph - h, width: w, height: h });
        } else if (el.text) {
          const size = el.w * pw / Math.max(6, el.text.length) * 1.7;
          pg.drawText(el.text, { x: el.x * pw, y: ph - el.y * ph - size, size: Math.min(size, 40), font, color: rgb(0.05, 0.12, 0.3) });
        }
      }
      download(new Blob([new Uint8Array(await doc.save())], { type: "application/pdf" }), `${fileName || "document"}-signe.pdf`);
    } catch { setBusy("Erreur lors de la création du PDF."); return; }
    setBusy("");
  };

  return (
    <div>
      {pad && <Pad onClose={() => setPad(false)} onDone={(url, aspect) => { setSig(url); setSigAspect(aspect); save("signature-image", url); setPad(false); const el: El = { id: uid(), page: page1Ref, kind: "sig", x: 0.3, y: 0.4, w: 0.28, img: url, aspect }; setEls((e) => [...e, el]); setSel(el.id); }} />}

      {!pages.length ? (
        <div className="rounded-2xl border-2 border-dashed border-line p-10 text-center">
          <p className="text-4xl">✍️</p>
          <h3 className="mt-3 text-xl font-bold">Signez un document PDF</h3>
          <p className="mx-auto mt-1 max-w-md text-sm text-muted">Importez votre PDF, posez votre signature (dessinée ou importée), le nom et la date où vous voulez, puis téléchargez le document signé. Tout reste dans votre appareil.</p>
          <label className="btn mt-5 inline-block cursor-pointer">📄 Choisir un PDF<input type="file" accept="application/pdf" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) openPdf(f); }} /></label>
          {busy && <p className="mt-3 text-sm text-muted">{busy}</p>}
        </div>
      ) : (
        <div className="grid gap-5 lg:grid-cols-[280px_1fr]">
          {/* Panneau d'outils */}
          <div className="space-y-4 lg:sticky lg:top-24 lg:self-start">
            <div className="rounded-xl border border-line p-4">
              <p className="font-semibold">Votre signature</p>
              {sig ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={sig} alt="signature" className="mt-2 h-16 w-auto rounded border border-line bg-white p-1" /> : <p className="mt-1 text-sm text-muted">Pas encore de signature.</p>}
              <div className="mt-2 flex flex-wrap gap-2">
                <button className="btn-ghost px-3 py-1.5 text-sm" onClick={() => setPad(true)}>✍️ Dessiner</button>
                <label className="btn-ghost cursor-pointer px-3 py-1.5 text-sm">📁 Importer<input type="file" accept="image/*" className="hidden" onChange={async (e) => { const f = e.target.files?.[0]; if (f) { const r = await imageToTransparentPng(f); setSig(r.url); setSigAspect(r.aspect); save("signature-image", r.url); } }} /></label>
              </div>
            </div>
            <label className="block"><span className="label">Nom du signataire</span>
              <input className="field" value={name} onChange={(e) => { setName(e.target.value); save("signature-nom", e.target.value); }} placeholder="Ex. Thierno O. Diallo" /></label>
            <div>
              <p className="label">Ajouter sur le document</p>
              <div className="grid grid-cols-2 gap-2">
                <button className="btn-ghost justify-center" onClick={() => addEl("sig")}>✍️ Signature</button>
                <button className="btn-ghost justify-center" onClick={() => addEl("initials")} disabled={!name}>🔤 Paraphe</button>
                <button className="btn-ghost justify-center" onClick={() => addEl("text")} disabled={!name}>🧑 Nom</button>
                <button className="btn-ghost justify-center" onClick={() => addEl("date")}>📅 Date</button>
              </div>
              <p className="mt-2 text-xs text-muted">Glissez un élément pour le déplacer, tirez le coin pour le redimensionner.</p>
            </div>
            <div className="flex flex-col gap-2">
              <button className="btn py-3" disabled={!els.length} onClick={exportPdf}>⬇ Télécharger le PDF signé</button>
              <label className="btn-ghost cursor-pointer justify-center text-sm">Changer de document<input type="file" accept="application/pdf" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) openPdf(f); }} /></label>
            </div>
            {busy && <p className="text-sm text-muted">{busy}</p>}
            <p className="rounded-lg bg-amber-50 p-2 text-xs text-amber-900">Signature visuelle, pratique pour la vie courante. Ce n&apos;est pas une signature électronique certifiée au sens légal.</p>
          </div>

          {/* Aperçu : une page à la fois, avec les flèches ← → */}
          <div>
            {pages.length > 1 && (
              <div className="sticky top-20 z-10 mb-3 flex items-center justify-center gap-3 rounded-xl border border-line bg-white/95 px-3 py-2 shadow-sm backdrop-blur">
                <button className="btn-ghost px-3 py-1.5 disabled:opacity-40" disabled={page1Ref === 0} onClick={() => setPage1Ref(Math.max(0, page1Ref - 1))} aria-label="Page précédente">←</button>
                <span className="text-sm font-semibold">Page {page1Ref + 1} / {pages.length}</span>
                <button className="btn-ghost px-3 py-1.5 disabled:opacity-40" disabled={page1Ref >= pages.length - 1} onClick={() => setPage1Ref(Math.min(pages.length - 1, page1Ref + 1))} aria-label="Page suivante">→</button>
              </div>
            )}
            {(() => { const i = page1Ref, pg = pages[i]; return (
              <div className="relative mx-auto w-full max-w-3xl select-none rounded-lg border border-line shadow-sm">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={pg.url} alt={`Page ${i + 1}`} className="pointer-events-none block w-full rounded-lg" draggable={false} />
                {/* Flèches posées sur la page */}
                {pages.length > 1 && <>
                  <button onClick={() => setPage1Ref(Math.max(0, i - 1))} disabled={i === 0} className="absolute left-2 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-black/55 text-lg text-white disabled:opacity-0" aria-label="Page précédente">←</button>
                  <button onClick={() => setPage1Ref(Math.min(pages.length - 1, i + 1))} disabled={i >= pages.length - 1} className="absolute right-2 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-black/55 text-lg text-white disabled:opacity-0" aria-label="Page suivante">→</button>
                </>}
                <span className="absolute left-2 top-2 rounded bg-black/50 px-2 py-0.5 text-xs text-white">Page {i + 1}</span>
                {els.filter((e) => e.page === i).map((el) => (
                  <Draggable key={el.id} el={el} selected={sel === el.id} onSelect={() => setSel(el.id)} onChange={(p) => upEl(el.id, p)} onDelete={() => delEl(el.id)} />
                ))}
              </div>
            ); })()}
          </div>
        </div>
      )}
    </div>
  );
}

// Élément déplaçable et redimensionnable sur une page
function Draggable({ el, selected, onSelect, onChange, onDelete }: { el: El; selected: boolean; onSelect: () => void; onChange: (p: Partial<El>) => void; onDelete: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const parent = () => ref.current!.parentElement!.getBoundingClientRect();
  const drag = (e: React.PointerEvent) => {
    e.stopPropagation(); onSelect(); (e.target as Element).setPointerCapture(e.pointerId);
    const r = parent(), sx = e.clientX, sy = e.clientY, ox = el.x, oy = el.y;
    const move = (ev: PointerEvent) => onChange({ x: Math.max(0, Math.min(1 - el.w, ox + (ev.clientX - sx) / r.width)), y: Math.max(0, Math.min(0.98, oy + (ev.clientY - sy) / r.height)) });
    const up = () => { window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); };
    window.addEventListener("pointermove", move); window.addEventListener("pointerup", up);
  };
  const resize = (e: React.PointerEvent) => {
    e.stopPropagation(); const r = parent(), sx = e.clientX, ow = el.w;
    const move = (ev: PointerEvent) => onChange({ w: Math.max(0.05, Math.min(0.9, ow + (ev.clientX - sx) / r.width)) });
    const up = () => { window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); };
    window.addEventListener("pointermove", move); window.addEventListener("pointerup", up);
  };
  const isImg = el.kind === "sig";
  return (
    <div ref={ref} onPointerDown={drag} className={`absolute cursor-move ${selected ? "outline outline-2 outline-brand" : "outline-dashed outline-1 outline-brand/40"}`}
      style={{ left: `${el.x * 100}%`, top: `${el.y * 100}%`, width: `${el.w * 100}%` }}>
      {isImg
        ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={el.img} alt="" className="pointer-events-none block w-full" draggable={false} />
        : <span className="pointer-events-none block whitespace-nowrap font-semibold text-[#0a3b7a]" style={{ fontSize: `clamp(10px, ${el.w * 9}vw, 40px)` }}>{el.text}</span>}
      {selected && <>
        <button onPointerDown={(e) => e.stopPropagation()} onClick={onDelete} className="absolute -right-2 -top-2 grid h-5 w-5 place-items-center rounded-full bg-red-600 text-xs text-white">×</button>
        <span onPointerDown={resize} className="absolute -bottom-1.5 -right-1.5 h-4 w-4 cursor-se-resize rounded-full border-2 border-white bg-brand" />
      </>}
    </div>
  );
}
