// Génère un PDF A4 propre à partir d'un résultat (titre, sections de lignes ou de paires label/valeur).
// Utilisé par les outils qui produisent une sortie (calculs, partage, tirage, tableau…).
import { download } from "./format";

export interface PdfSection { heading?: string; rows?: [string, string][]; lines?: string[] }
export interface PdfData { title: string; subtitle?: string; sections: PdfSection[]; filename: string }

export async function downloadResultPdf(d: PdfData) {
  const { PDFDocument, StandardFonts, rgb } = await import("pdf-lib");
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const W = 595.28, H = 841.89, M = 48;
  const brand = rgb(10 / 255, 74 / 255, 163 / 255), gray = rgb(0.42, 0.42, 0.42), ink = rgb(0.1, 0.1, 0.1), line = rgb(0.85, 0.85, 0.85);
  let page = doc.addPage([W, H]); let y = H - M;
  // Remplace les espaces fines/insécables (séparateurs de milliers français) non encodables par la police.
  const clean = (t: string) => String(t).replace(/[    ⁠]/g, " ");
  const wrap = (t: string, size: number, maxW: number, f = font) => {
    const out: string[] = [];
    for (const para of clean(t).split("\n")) { let ln = ""; for (const w of para.split(/\s+/)) { const tt = ln ? ln + " " + w : w; if (f.widthOfTextAtSize(tt, size) > maxW && ln) { out.push(ln); ln = w; } else ln = tt; } out.push(ln); }
    return out;
  };
  const need = (h: number) => { if (y - h < M + 24) { page = doc.addPage([W, H]); y = H - M; } };
  const text = (t: string, x: number, size: number, f = font, color = ink) => { page.drawText(clean(t), { x, y, size, font: f, color }); };

  // En-tête
  text(d.title, M, 18, bold, ink); y -= 22;
  if (d.subtitle) { text(d.subtitle, M, 10, font, gray); y -= 14; }
  y -= 4; page.drawLine({ start: { x: M, y }, end: { x: W - M, y }, thickness: 1.2, color: brand }); y -= 18;

  for (const s of d.sections) {
    if (s.heading) { need(22); text(s.heading, M, 12, bold, brand); y -= 18; }
    for (const [label, value] of s.rows || []) {
      need(16);
      const lb = clean(label), vl = clean(value);
      page.drawText(lb, { x: M, y, size: 10, font, color: gray });
      const vw = bold.widthOfTextAtSize(vl, 10);
      page.drawText(vl, { x: W - M - vw, y, size: 10, font: bold, color: ink });
      y -= 7; page.drawLine({ start: { x: M, y }, end: { x: W - M, y }, thickness: 0.4, color: line }); y -= 9;
    }
    for (const l of s.lines || []) {
      for (const sub of wrap(l, 10, W - 2 * M)) { need(14); text(sub, M, 10, font, ink); y -= 14; }
    }
    y -= 8;
  }

  // Pied de page
  const pages = doc.getPages();
  pages.forEach((p, i) => {
    p.drawText("Créé avec NaamouApps — naamouapps.com", { x: M, y: 28, size: 8, font, color: gray });
    const num = `${i + 1}/${pages.length}`;
    p.drawText(num, { x: W - M - font.widthOfTextAtSize(num, 8), y: 28, size: 8, font, color: gray });
  });

  download(new Blob([new Uint8Array(await doc.save())], { type: "application/pdf" }), d.filename.endsWith(".pdf") ? d.filename : d.filename + ".pdf");
}
