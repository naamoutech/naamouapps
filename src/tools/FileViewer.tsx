"use client";
import { getPdfjs } from "@/lib/pdfjs";
import { useEffect, useRef, useState } from "react";
import GeoView, { type Shape } from "./viewer/GeoView";
import { fromGeoJSON, looksGeographic, parseDxf, parseGpx, parseKml, parseShpZip } from "./viewer/parse";

type View =
  | { k: "pdf"; data: ArrayBuffer }
  | { k: "html"; html: string; note?: string }
  | { k: "sheet"; sheets: { name: string; rows: string[][] }[] }
  | { k: "slides"; slides: { texts: string[]; images: string[] }[] }
  | { k: "image"; url: string }
  | { k: "text"; text: string }
  | { k: "geo"; shapes: Shape[]; unit: string; geographic: boolean }
  | { k: "error"; message: string };

const ext = (n: string) => n.toLowerCase().split(".").pop() || "";
const size = (b: number) => (b > 1048576 ? `${(b / 1048576).toFixed(1)} Mo` : `${Math.max(1, Math.round(b / 1024))} Ko`);
const TEXT_EXT = ["txt", "md", "json", "xml", "html", "htm", "css", "js", "ts", "log", "ini", "yml", "yaml", "sql", "php", "py", "java", "c", "cpp", "srt", "vcf"];

function PdfPages({ data }: { data: ArrayBuffer }) {
  const [pages, setPages] = useState<string[]>([]);
  const [info, setInfo] = useState("Chargement…");
  const [zoom, setZoom] = useState(1);
  const [cur, setCur] = useState(0);
  useEffect(() => {
    let cancel = false;
    (async () => {
      const pdfjs = await getPdfjs();
      const doc = await pdfjs.getDocument({ data: data.slice(0) }).promise;
      if (cancel) return;
      const out: string[] = [];
      for (let i = 1; i <= doc.numPages && !cancel; i++) {
        const page = await doc.getPage(i), vp = page.getViewport({ scale: 2 });
        const c = document.createElement("canvas"); c.width = vp.width; c.height = vp.height;
        await page.render({ canvasContext: c.getContext("2d")!, viewport: vp }).promise;
        out.push(c.toDataURL("image/jpeg", 0.85));
      }
      if (!cancel) { setPages(out); setInfo(`${doc.numPages} page(s)`); setCur(0); }
    })().catch(() => setInfo("Ce PDF n'a pas pu être lu (protégé ou endommagé)."));
    return () => { cancel = true; };
  }, [data]);
  const go = (d: number) => setCur((c) => Math.max(0, Math.min(pages.length - 1, c + d)));
  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-2 text-sm text-muted">
        <span>{info}</span>
        {pages.length > 1 && <span className="flex items-center gap-1">
          <button className="btn-ghost h-8 px-3 py-0 disabled:opacity-40" disabled={cur === 0} onClick={() => go(-1)} aria-label="Page précédente">←</button>
          <span className="min-w-[80px] text-center font-semibold text-ink">Page {cur + 1} / {pages.length}</span>
          <button className="btn-ghost h-8 px-3 py-0 disabled:opacity-40" disabled={cur >= pages.length - 1} onClick={() => go(1)} aria-label="Page suivante">→</button>
        </span>}
        <span className="ml-auto flex items-center gap-1">
          <button className="btn-ghost h-8 px-3 py-0" onClick={() => setZoom(Math.max(0.5, +(zoom - 0.2).toFixed(1)))}>−</button>
          <span className="w-12 text-center">{Math.round(zoom * 100)} %</span>
          <button className="btn-ghost h-8 px-3 py-0" onClick={() => setZoom(Math.min(3, +(zoom + 0.2).toFixed(1)))}>+</button>
        </span>
      </div>
      <div className="relative max-h-[75vh] overflow-auto rounded-lg bg-stone-100 p-4 text-center">
        {pages[cur] && /* eslint-disable-next-line @next/next/no-img-element */ (
          <img src={pages[cur]} alt={`Page ${cur + 1}`} className="mx-auto block rounded border border-line bg-white shadow-sm" style={{ width: `${zoom * 100}%`, maxWidth: zoom <= 1 ? "100%" : "none" }} />
        )}
      </div>
      {pages.length > 1 && <div className="mt-2 flex justify-center gap-2">
        <button className="btn-ghost px-4 disabled:opacity-40" disabled={cur === 0} onClick={() => go(-1)}>← Précédent</button>
        <button className="btn-ghost px-4 disabled:opacity-40" disabled={cur >= pages.length - 1} onClick={() => go(1)}>Suivant →</button>
      </div>}
    </div>
  );
}

async function readPptx(buf: ArrayBuffer) {
  const JSZip = (await import("jszip")).default;
  const zip = await JSZip.loadAsync(buf);
  const names = Object.keys(zip.files).filter((n) => /^ppt\/slides\/slide\d+\.xml$/.test(n)).sort((a, b) => parseInt(a.match(/\d+/)![0]) - parseInt(b.match(/\d+/)![0]));
  const slides = [];
  for (const n of names) {
    const xml = await zip.file(n)!.async("text");
    const doc = new DOMParser().parseFromString(xml, "text/xml");
    const texts = Array.from(doc.getElementsByTagName("a:p")).map((p) => Array.from(p.getElementsByTagName("a:t")).map((t) => t.textContent).join("")).filter((t) => t.trim());
    const rels = zip.file(n.replace("slides/", "slides/_rels/") + ".rels");
    const images: string[] = [];
    if (rels) {
      const r = new DOMParser().parseFromString(await rels.async("text"), "text/xml");
      for (const rel of Array.from(r.getElementsByTagName("Relationship"))) {
        const target = rel.getAttribute("Target") || "";
        if (/\.(png|jpe?g|gif)$/i.test(target)) {
          const path = "ppt/" + target.replace(/^\.\.\//, "");
          const f = zip.file(path);
          if (f) images.push(URL.createObjectURL(await f.async("blob")));
        }
      }
    }
    slides.push({ texts, images });
  }
  return slides;
}

async function open(file: File): Promise<View> {
  const e = ext(file.name);
  try {
    if (e === "pdf") return { k: "pdf", data: await file.arrayBuffer() };
    if (e === "docx") {
      const mammoth = (await import("mammoth")).default;
      const r = await mammoth.convertToHtml({ arrayBuffer: await file.arrayBuffer() });
      return { k: "html", html: r.value, note: "Mise en page simplifiée : le texte, les titres, les tableaux et les images sont affichés." };
    }
    if (["xlsx", "xls", "xlsm", "ods", "csv"].includes(e)) {
      const XLSX = await import("xlsx");
      const wb = XLSX.read(await file.arrayBuffer(), { type: "array", cellDates: true });
      return { k: "sheet", sheets: wb.SheetNames.map((name) => ({ name, rows: XLSX.utils.sheet_to_json<string[]>(wb.Sheets[name], { header: 1, raw: false, defval: "" }).slice(0, 2000) })) };
    }
    if (e === "pptx") return { k: "slides", slides: await readPptx(await file.arrayBuffer()) };
    if (["png", "jpg", "jpeg", "gif", "webp", "bmp", "svg", "avif"].includes(e)) return { k: "image", url: URL.createObjectURL(file) };
    if (e === "dxf") { const { shapes, unit } = await parseDxf(await file.text()); return { k: "geo", shapes, unit, geographic: false }; }
    if (e === "kml") { const s = parseKml(await file.text()); return { k: "geo", shapes: s, unit: "°", geographic: true }; }
    if (e === "kmz") {
      const JSZip = (await import("jszip")).default;
      const zip = await JSZip.loadAsync(await file.arrayBuffer());
      const kml = Object.keys(zip.files).find((n) => n.toLowerCase().endsWith(".kml"));
      if (!kml) return { k: "error", message: "Aucun fichier KML trouvé dans ce KMZ." };
      return { k: "geo", shapes: parseKml(await zip.file(kml)!.async("text")), unit: "°", geographic: true };
    }
    if (e === "gpx") return { k: "geo", shapes: parseGpx(await file.text()), unit: "°", geographic: true };
    if (e === "geojson" || (e === "json" && /"type"\s*:\s*"(Feature|FeatureCollection)"/.test(await file.slice(0, 2000).text()))) {
      const s = fromGeoJSON(JSON.parse(await file.text()));
      return { k: "geo", shapes: s, unit: "", geographic: looksGeographic(s) };
    }
    if (e === "zip") {
      const s = await parseShpZip(await file.arrayBuffer());
      return { k: "geo", shapes: s, unit: "", geographic: looksGeographic(s) };
    }
    if (e === "dwg") return { k: "error", message: "Le format DWG est fermé et ne peut pas être lu dans le navigateur. Dans votre logiciel de dessin, faites « Enregistrer sous » → DXF, puis ouvrez le fichier DXF ici." };
    if (e === "doc" || e === "ppt") return { k: "error", message: `L'ancien format .${e} n'est pas pris en charge. Enregistrez le fichier au format .${e}x depuis votre logiciel, puis ouvrez-le ici.` };
    if (e === "shp") return { k: "error", message: "Un shapefile est composé de plusieurs fichiers (.shp, .dbf, .shx, .prj). Mettez-les ensemble dans un fichier .zip, puis ouvrez ce zip ici." };
    if (TEXT_EXT.includes(e) || file.type.startsWith("text/")) return { k: "text", text: await file.text() };
    return { k: "error", message: `Le format .${e} n'est pas encore pris en charge.` };
  } catch {
    return { k: "error", message: "Ce fichier n'a pas pu être lu. Il est peut-être protégé, endommagé ou d'un format différent de son extension." };
  }
}

export default function FileViewer() {
  const [file, setFile] = useState<File | null>(null);
  const [view, setView] = useState<View | null>(null);
  const [busy, setBusy] = useState(false);
  const [sheet, setSheet] = useState(0);
  const [over, setOver] = useState(false);

  const load = async (f?: File | null) => {
    if (!f) return;
    setFile(f); setBusy(true); setView(null); setSheet(0);
    setView(await open(f));
    setBusy(false);
  };

  return (
    <div className="space-y-5">
      <label onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={(e) => { e.preventDefault(); setOver(false); load(e.dataTransfer.files?.[0]); }}
        className={`flex cursor-pointer flex-col items-center rounded-xl border-2 border-dashed px-6 py-8 text-center ${over ? "border-brand bg-brand-soft" : "border-line bg-paper hover:border-brand"}`}>
        <span className="text-4xl">📂</span>
        <span className="mt-2 font-semibold">{file ? `${file.name} (${size(file.size)})` : "Choisir ou déposer un fichier"}</span>
        <span className="mt-1 text-sm text-muted">PDF · Word (.docx) · Excel (.xlsx, .xls, .ods, .csv) · PowerPoint (.pptx) · Images · Textes</span>
        <span className="text-sm text-muted">Topographie : DXF · KML / KMZ · GPX · GeoJSON · Shapefile (.zip)</span>
        <input type="file" className="hidden" onChange={(e) => load(e.target.files?.[0])} />
      </label>

      {busy && <p className="text-center text-muted">Ouverture du fichier…</p>}
      {view?.k === "error" && <p className="rounded-lg bg-amber-50 p-4 text-amber-900">{view.message}</p>}
      {view?.k === "pdf" && <PdfPages data={view.data} />}
      {view?.k === "html" && (
        <div>
          {view.note && <p className="mb-2 text-xs text-muted">{view.note}</p>}
          <div className="docx-view max-h-[75vh] overflow-auto rounded-lg border border-line bg-white p-8 leading-relaxed" dangerouslySetInnerHTML={{ __html: view.html }} />
        </div>
      )}
      {view?.k === "sheet" && (
        <div>
          {view.sheets.length > 1 && (
            <div className="mb-2 flex flex-wrap gap-1">
              {view.sheets.map((s, i) => <button key={s.name} onClick={() => setSheet(i)} className={`rounded-t-lg border px-3 py-1.5 text-sm ${sheet === i ? "border-brand bg-brand text-white" : "border-line bg-white"}`}>{s.name}</button>)}
            </div>
          )}
          <div className="max-h-[70vh] overflow-auto rounded-lg border border-line bg-white">
            <table className="text-sm">
              <tbody>
                {view.sheets[sheet]?.rows.map((r, i) => (
                  <tr key={i} className={i === 0 ? "sticky top-0 bg-paper font-semibold" : "border-t border-line"}>
                    <td className="border-r border-line bg-paper px-2 text-right text-xs text-muted">{i + 1}</td>
                    {r.map((c, j) => <td key={j} className="whitespace-nowrap border-r border-line px-3 py-1.5">{String(c)}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
      {view?.k === "slides" && (
        <div className="grid gap-4 md:grid-cols-2">
          {view.slides.map((s, i) => (
            <div key={i} className="aspect-video overflow-auto rounded-lg border border-line bg-white p-5 shadow-sm">
              <p className="mb-2 text-xs font-semibold text-brand">Diapositive {i + 1}</p>
              {s.texts.map((t, j) => <p key={j} className={j === 0 ? "text-lg font-bold" : "text-sm"}>{t}</p>)}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <div className="mt-2 flex flex-wrap gap-2">{s.images.map((u, j) => <img key={j} src={u} alt="" className="max-h-32 rounded" />)}</div>
            </div>
          ))}
          {view.slides.length === 0 && <p className="text-muted">Aucune diapositive trouvée.</p>}
        </div>
      )}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {view?.k === "image" && <img src={view.url} alt={file?.name} className="mx-auto max-h-[75vh] rounded-lg border border-line" />}
      {view?.k === "text" && <pre className="max-h-[75vh] overflow-auto whitespace-pre-wrap rounded-lg border border-line bg-white p-4 font-mono text-sm">{view.text}</pre>}
      {view?.k === "geo" && (view.shapes.length ? <GeoView key={file?.name} shapes={view.shapes} unit={view.unit} geographic={view.geographic} /> : <p className="rounded-lg bg-amber-50 p-4 text-amber-900">Aucun élément dessinable trouvé dans ce fichier.</p>)}

      <p className="text-xs text-muted">🔒 Le fichier est ouvert dans votre appareil, rien n&apos;est envoyé sur internet. Les présentations PowerPoint s&apos;affichent en version simplifiée (textes et images).</p>
    </div>
  );
}
