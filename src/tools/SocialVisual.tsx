"use client";
import { useEffect, useState } from "react";
import { load, save } from "@/lib/storage";
import { download } from "@/lib/format";
import { FONTS, SCALES, DEFAULT_FONT } from "@/lib/formatting";

// Créateur de visuels : 50 modèles originaux (5 mises en page × 10 palettes), formats réseaux + banderoles.
type Layout = "classique" | "centre" | "bandeau" | "cadre" | "cote";
interface Fmt { w: number; h: number; label: string; group: string }
const FORMATS: Record<string, Fmt> = {
  carre: { w: 1080, h: 1080, label: "Post carré (1:1)", group: "Réseaux sociaux" },
  story: { w: 1080, h: 1920, label: "Story (9:16)", group: "Réseaux sociaux" },
  banniereweb: { w: 1200, h: 628, label: "Bannière web (1.91:1)", group: "Réseaux sociaux" },
  flyer: { w: 1240, h: 1754, label: "Flyer A4", group: "Impression" },
  b46: { w: 1600, h: 2400, label: "Banderole 4' × 6'", group: "Banderoles (impression)" },
  b26: { w: 800, h: 2400, label: "Banderole 2' × 6'", group: "Banderoles (impression)" },
  roll36: { w: 1200, h: 2400, label: "Roll-up 3' × 6'", group: "Banderoles (impression)" },
  roll25: { w: 960, h: 2400, label: "Roll-up 2' × 5'", group: "Banderoles (impression)" },
  b28: { w: 600, h: 2400, label: "Banderole 2' × 8'", group: "Banderoles (impression)" },
};
const PALETTES: { c1: string; c2: string; accent: string; light: boolean }[] = [
  { c1: "#0a4aa3", c2: "#0a2a6b", accent: "#f5b301", light: true },
  { c1: "#111827", c2: "#1f2937", accent: "#d4af37", light: true },
  { c1: "#064e3b", c2: "#047857", accent: "#fbbf24", light: true },
  { c1: "#7c1d2e", c2: "#b4304a", accent: "#f5d0a9", light: true },
  { c1: "#4c1d95", c2: "#7c3aed", accent: "#fde047", light: true },
  { c1: "#0f766e", c2: "#0891b2", accent: "#fde68a", light: true },
  { c1: "#b45309", c2: "#ea580c", accent: "#111827", light: true },
  { c1: "#9d174d", c2: "#db2777", accent: "#fde68a", light: true },
  { c1: "#e2e8f0", c2: "#f8fafc", accent: "#0a4aa3", light: false },
  { c1: "#334155", c2: "#0f172a", accent: "#38bdf8", light: true },
];
const LAYOUTS: Layout[] = ["classique", "centre", "bandeau", "cadre", "cote"];
// 50 modèles = chaque palette déclinée sur les 5 mises en page.
const TEMPLATES = PALETTES.flatMap((_, pi) => LAYOUTS.map((lay) => ({ pi, lay }))).map((t, i) => ({ ...t, id: i + 1 }));

interface Data { fmt: string; layout: Layout; bgType: "degrade" | "couleur" | "image"; c1: string; c2: string; accent: string; light: boolean; image: string; overlay: number; eyebrow: string; title: string; subtitle: string; bullets: string; cta: string; footer: string; logo: string; font: string; textScale: number }
const DEF: Data = { fmt: "carre", layout: "classique", bgType: "degrade", c1: PALETTES[0].c1, c2: PALETTES[0].c2, accent: PALETTES[0].accent, light: true, image: "", overlay: 0.4, eyebrow: "", title: "", subtitle: "", bullets: "", cta: "", footer: "", logo: "", font: DEFAULT_FONT, textScale: 1 };
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
const contrast = (hex: string) => { const h = hex.replace("#", ""); const r = parseInt(h.slice(0, 2), 16), g = parseInt(h.slice(2, 4), 16), b = parseInt(h.slice(4, 6), 16); return (0.299 * r + 0.587 * g + 0.114 * b) > 150 ? "#111827" : "#ffffff"; };
function wrap(text: string, maxChars: number): string[] {
  const out: string[] = [];
  for (const para of text.split("\n")) { if (!para) { continue; } let line = ""; for (const w of para.split(/\s+/)) { if ((line + " " + w).trim().length > maxChars) { if (line) out.push(line); line = w; } else line = (line + " " + w).trim(); } if (line) out.push(line); }
  return out;
}

function buildSvg(d: Data, exportMode = false): string {
  const { w, h } = FORMATS[d.fmt]; const pad = Math.round(w * 0.08);
  const ink = d.light ? "#ffffff" : "#111827"; const sub = d.light ? "rgba(255,255,255,0.88)" : "#374151";
  const tall = h / w > 1.6;
  const titleSize = Math.round(w * (tall ? 0.11 : d.fmt === "banniereweb" ? 0.07 : 0.085) * (d.textScale || 1));
  const lh = titleSize * 1.12;
  const innerX = d.layout === "cote" ? Math.round(w * 0.16) + pad : pad;
  const contentW = d.layout === "cote" ? w - innerX - pad : w - pad * 2;
  const tC = wrap(d.title || "Votre titre ici", Math.floor(contentW / (titleSize * 0.52)));
  const sC = d.subtitle ? wrap(d.subtitle, Math.floor(contentW / (titleSize * 0.42 * 0.52))) : [];
  const bl = d.bullets.split("\n").map((x) => x.trim()).filter(Boolean);

  // Fond
  let bg: string;
  if (d.bgType === "image" && d.image) bg = `<image href="${d.image}" x="0" y="0" width="${w}" height="${h}" preserveAspectRatio="xMidYMid slice"/><rect width="${w}" height="${h}" fill="#000" opacity="${d.overlay}"/>`;
  else if (d.bgType === "couleur") bg = `<rect width="${w}" height="${h}" fill="${d.c1}"/>`;
  else bg = `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${d.c1}"/><stop offset="1" stop-color="${d.c2}"/></linearGradient></defs><rect width="${w}" height="${h}" fill="url(#g)"/>`;

  // Bloc de texte
  const block = (x: number, align: "start" | "middle", startY: number, opts: { title?: boolean; body?: boolean; titleFill?: string } = {}) => {
    const show = { title: opts.title ?? true, body: opts.body ?? true }; const tf = opts.titleFill || ink; const parts: string[] = []; let y = startY;
    if (show.title) {
      if (d.eyebrow) { parts.push(`<text x="${x}" y="${y}" text-anchor="${align}" font-size="${Math.round(titleSize * 0.34)}" font-weight="700" letter-spacing="3" fill="${d.accent}">${esc(d.eyebrow.toUpperCase())}</text>`); y += titleSize * 0.95; }
      tC.forEach((l) => { parts.push(`<text x="${x}" y="${y}" text-anchor="${align}" font-size="${titleSize}" font-weight="800" fill="${tf}">${esc(l)}</text>`); y += lh; });
      const barW = Math.round(w * 0.14); const bx = align === "middle" ? x - barW / 2 : x;
      parts.push(`<rect x="${bx}" y="${y - lh * 0.55}" width="${barW}" height="${Math.round(titleSize * 0.12)}" rx="2" fill="${d.accent}"/>`); y += titleSize * 0.2;
    }
    if (show.body) {
      sC.forEach((l) => { y += titleSize * 0.62; parts.push(`<text x="${x}" y="${y}" text-anchor="${align}" font-size="${Math.round(titleSize * 0.42)}" fill="${sub}">${esc(l)}</text>`); });
      bl.forEach((b) => { y += titleSize * 0.6; parts.push(`<text x="${x}" y="${y}" text-anchor="${align}" font-size="${Math.round(titleSize * 0.4)}" fill="${sub}">• ${esc(b)}</text>`); });
      if (d.cta) { y += titleSize * 1.2; const cw = d.cta.length * titleSize * 0.28 + titleSize; const cx = align === "middle" ? x - cw / 2 : x; parts.push(`<rect x="${cx}" y="${y - titleSize * 0.58}" rx="${titleSize * 0.42}" width="${cw}" height="${titleSize * 0.88}" fill="${d.accent}"/><text x="${cx + cw / 2}" y="${y}" text-anchor="middle" font-size="${Math.round(titleSize * 0.4)}" font-weight="700" fill="${contrast(d.accent)}">${esc(d.cta)}</text>`); }
    }
    return { parts: parts.join(""), endY: y };
  };

  const estH = (d.eyebrow ? titleSize * 0.95 : 0) + tC.length * lh + sC.length * titleSize * 0.62 + bl.length * titleSize * 0.6 + (d.cta ? titleSize * 1.4 : 0);
  const deco: string[] = [];
  let body = "";
  if (d.layout === "classique") { body = block(pad, "start", Math.max(pad + titleSize, (h - estH) / 2 + titleSize)).parts; }
  else if (d.layout === "centre") { body = block(w / 2, "middle", Math.max(pad + titleSize, (h - estH) / 2 + titleSize)).parts; }
  else if (d.layout === "cadre") { deco.push(`<rect x="${pad * 0.6}" y="${pad * 0.6}" width="${w - pad * 1.2}" height="${h - pad * 1.2}" fill="none" stroke="${d.accent}" stroke-width="${Math.round(w * 0.012)}"/>`); body = block(w / 2, "middle", (h - estH) / 2 + titleSize).parts; }
  else if (d.layout === "cote") { deco.push(`<rect x="0" y="0" width="${Math.round(w * 0.11)}" height="${h}" fill="${d.accent}"/>`); body = block(innerX, "start", Math.max(pad + titleSize, (h - estH) / 2 + titleSize)).parts; }
  else { // bandeau
    const bandH = Math.round((d.eyebrow ? titleSize * 0.95 : 0) + tC.length * lh + titleSize * 1.2 + pad);
    deco.push(`<rect x="0" y="0" width="${w}" height="${bandH}" fill="${d.accent}"/>`);
    const tfill = contrast(d.accent);
    body = block(pad, "start", pad + titleSize, { title: true, body: false, titleFill: tfill }).parts + block(pad, "start", bandH + pad + titleSize * 0.4, { title: false, body: true }).parts;
  }

  const extras: string[] = [];
  if (d.footer) extras.push(`<text x="${pad}" y="${h - pad * 0.55}" font-size="${Math.round(titleSize * 0.34)}" fill="${sub}">${esc(d.footer)}</text>`);
  if (d.logo) { const ls = Math.round(w * 0.16); extras.push(`<image href="${d.logo}" x="${w - pad - ls}" y="${pad * 0.5}" width="${ls}" height="${ls}" preserveAspectRatio="xMidYMid meet"/>`); }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" font-family="${d.font || "Arial, Helvetica, sans-serif"}">${bg}${deco.join("")}${body}${extras.join("")}${exportMode ? "" : ""}</svg>`;
}

function thumb(pi: number, lay: Layout): string {
  const p = PALETTES[pi]; const ink = p.light ? "#ffffff" : "#111827";
  const bg = `<defs><linearGradient id="t" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${p.c1}"/><stop offset="1" stop-color="${p.c2}"/></linearGradient></defs><rect width="120" height="120" fill="url(#t)"/>`;
  const bar = (x: number, w: number, y: number, h: number, f: string) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="${f}"/>`;
  let d = "";
  if (lay === "classique") d = bar(16, 60, 34, 10, ink) + bar(16, 40, 48, 10, ink) + bar(16, 22, 64, 5, p.accent) + bar(16, 50, 78, 5, ink);
  else if (lay === "centre") d = bar(30, 60, 40, 10, ink) + bar(44, 32, 56, 5, p.accent) + bar(34, 52, 70, 5, ink);
  else if (lay === "bandeau") d = bar(0, 120, 0, 44, p.accent) + bar(14, 50, 16, 10, contrast(p.accent)) + bar(16, 60, 64, 6, ink) + bar(16, 44, 78, 6, ink);
  else if (lay === "cadre") d = `<rect x="10" y="10" width="100" height="100" fill="none" stroke="${p.accent}" stroke-width="4"/>` + bar(34, 52, 50, 9, ink) + bar(44, 32, 66, 5, ink);
  else d = bar(0, 14, 0, 120, p.accent) + bar(26, 60, 40, 10, ink) + bar(26, 22, 56, 5, p.accent) + bar(26, 50, 70, 5, ink);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="100%">${bg}${d}</svg>`;
}

export default function SocialVisual() {
  const [d, setD] = useState<Data>(DEF);
  const [gallery, setGallery] = useState(false);
  useEffect(() => { setD({ ...DEF, ...load<Partial<Data>>("studio-visuel", {}) }); }, []);
  const up = (p: Partial<Data>) => { const n = { ...d, ...p }; setD(n); save("studio-visuel", n); };
  const applyTpl = (pi: number, lay: Layout) => { const p = PALETTES[pi]; up({ layout: lay, c1: p.c1, c2: p.c2, accent: p.accent, light: p.light, bgType: d.bgType === "image" ? "image" : "degrade" }); setGallery(false); };
  const upImg = (file: File | undefined, key: "image" | "logo") => { if (!file) return; const r = new FileReader(); r.onload = () => { const img = new Image(); img.onload = () => { const max = key === "logo" ? 400 : 1600; const k = Math.min(1, max / Math.max(img.width, img.height)); const cv = document.createElement("canvas"); cv.width = img.width * k; cv.height = img.height * k; cv.getContext("2d")!.drawImage(img, 0, 0, cv.width, cv.height); up({ [key]: cv.toDataURL("image/png") } as Partial<Data>); }; img.src = r.result as string; }; r.readAsDataURL(file); };

  const { w, h } = FORMATS[d.fmt];
  const svg = buildSvg(d);
  const dl = () => { const img = new Image(); img.onload = () => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; cv.getContext("2d")!.drawImage(img, 0, 0); cv.toBlob((b) => b && download(b, `visuel-${d.fmt}.png`), "image/png"); }; img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(buildSvg(d, true)); };
  const f = (k: keyof Data, label: string, ph = "") => <label className="block"><span className="label">{label}</span><input className="field" value={d[k] as string} onChange={(e) => up({ [k]: e.target.value } as Partial<Data>)} placeholder={ph} /></label>;
  const groups = Array.from(new Set(Object.values(FORMATS).map((x) => x.group)));

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,370px)_minmax(0,1fr)]">
      <div className="space-y-3">
        <div className="flex gap-2">
          <button className="btn flex-1" onClick={() => setGallery((v) => !v)}>🎨 Modèles (50)</button>
        </div>
        {gallery && (
          <div className="rounded-xl border border-line p-2">
            <p className="mb-2 text-xs text-muted">50 modèles originaux. Cliquez pour appliquer, puis modifiez le texte.</p>
            <div className="grid max-h-80 grid-cols-4 gap-2 overflow-y-auto">
              {TEMPLATES.map((t) => (
                <button key={t.id} onClick={() => applyTpl(t.pi, t.lay)} title={`Modèle ${t.id}`} className="overflow-hidden rounded-lg border border-line hover:ring-2 hover:ring-brand">
                  <div dangerouslySetInnerHTML={{ __html: thumb(t.pi, t.lay) }} />
                </button>
              ))}
            </div>
          </div>
        )}
        <div><p className="label">Taille</p>
          <select className="field" value={d.fmt} onChange={(e) => up({ fmt: e.target.value })}>
            {groups.map((g) => <optgroup key={g} label={g}>{Object.entries(FORMATS).filter(([, v]) => v.group === g).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</optgroup>)}
          </select>
        </div>
        <div><p className="label">Mise en page</p><div className="grid grid-cols-5 gap-1">{LAYOUTS.map((l) => <button key={l} onClick={() => up({ layout: l })} className={`rounded-md border px-1 py-1.5 text-xs capitalize ${d.layout === l ? "border-brand bg-brand-soft font-semibold" : "border-line bg-white"}`}>{l}</button>)}</div></div>
        <div className="rounded-xl border border-line bg-paper p-3">
          <p className="label">Mise en forme manuelle</p>
          <div className="mt-1 grid gap-3 sm:grid-cols-2">
            <label className="block"><span className="text-xs text-muted">Police</span>
              <select className="field mt-1" value={d.font} onChange={(e) => up({ font: e.target.value })} style={{ fontFamily: d.font }}>
                {FONTS.map(([lab, val]) => <option key={val} value={val} style={{ fontFamily: val }}>{lab}</option>)}
              </select>
            </label>
            <div><span className="text-xs text-muted">Taille du texte</span>
              <div className="mt-1 flex gap-1">{SCALES.map(([lab, val]) => <button key={lab} onClick={() => up({ textScale: val })} className={`flex-1 rounded-lg border px-2 py-2 text-xs ${(d.textScale || 1) === val ? "border-brand bg-brand-soft font-semibold text-brand-dark" : "border-line bg-white"}`}>{lab}</button>)}</div>
            </div>
          </div>
        </div>
        <div><p className="label">Fond</p>
          <div className="mb-2 flex gap-2">{([["degrade", "Dégradé"], ["couleur", "Couleur"], ["image", "Photo"]] as const).map(([k, l]) => <button key={k} onClick={() => up({ bgType: k })} className={`rounded-lg border px-3 py-1.5 text-sm ${d.bgType === k ? "border-brand bg-brand-soft font-semibold" : "border-line bg-white"}`}>{l}</button>)}</div>
          {d.bgType !== "image" && <div className="flex flex-wrap gap-2">{PALETTES.map((p, i) => <button key={i} onClick={() => up({ c1: p.c1, c2: p.c2, accent: p.accent, light: p.light })} className={`h-8 w-8 rounded-full border-2 ${d.c1 === p.c1 ? "border-brand ring-2 ring-brand/30" : "border-line"}`} style={{ background: `linear-gradient(135deg,${p.c1},${p.c2})` }} />)}</div>}
          {d.bgType === "image" && <div><input type="file" accept="image/*" className="text-sm" onChange={(e) => upImg(e.target.files?.[0], "image")} /><label className="mt-2 block text-xs">Assombrir le fond<input type="range" min={0} max={0.7} step={0.05} value={d.overlay} onChange={(e) => up({ overlay: Number(e.target.value) })} className="w-full" /></label></div>}
        </div>
        {f("eyebrow", "Accroche (petit, en haut)", "Ex. NOUS RECRUTONS")}
        {f("title", "Titre", "Ex. Rejoignez notre équipe")}
        {f("subtitle", "Sous-titre (facultatif)")}
        <label className="block"><span className="label">Liste / points (une ligne chacun)</span><textarea className="field h-24" value={d.bullets} onChange={(e) => up({ bullets: e.target.value })} placeholder={"Infographe\nChef(fe) de Publicité\nCommunity Manager"} /></label>
        {f("cta", "Bouton d'appel (facultatif)", "Ex. Postulez au 620 00 00 00")}
        {f("footer", "Pied (contact, @page)")}
        <label className="block"><span className="label">Logo (facultatif)</span><input type="file" accept="image/*" className="text-sm" onChange={(e) => upImg(e.target.files?.[0], "logo")} />{d.logo && <button className="ml-2 text-xs underline" onClick={() => up({ logo: "" })}>Retirer</button>}</label>
      </div>
      <div className="lg:sticky lg:top-24 lg:self-start">
        <div className="mx-auto overflow-hidden rounded-xl border border-line shadow-sm [&>svg]:block [&>svg]:h-auto [&>svg]:w-full" style={{ maxWidth: h / w > 1.3 ? 340 : "100%" }} dangerouslySetInnerHTML={{ __html: svg }} />
        <div className="mt-3"><button className="btn" onClick={dl}>⬇ Télécharger le visuel (PNG HD)</button></div>
        <p className="mt-2 text-xs text-muted">Formats réseaux et banderoles d&apos;impression. Pour une banderole, gardez le texte court et gros.</p>
      </div>
    </div>
  );
}
