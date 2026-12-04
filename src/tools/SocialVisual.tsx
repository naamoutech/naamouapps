"use client";
import { useEffect, useState } from "react";
import { load, save } from "@/lib/storage";
import { download } from "@/lib/format";

// Créateur de visuels réseaux sociaux : post, story, bannière, flyer. Export PNG HD.
type Fmt = "carre" | "story" | "banniere" | "flyer";
const FORMATS: Record<Fmt, { w: number; h: number; label: string }> = {
  carre: { w: 1080, h: 1080, label: "Post carré" },
  story: { w: 1080, h: 1920, label: "Story" },
  banniere: { w: 1200, h: 628, label: "Bannière" },
  flyer: { w: 1240, h: 1754, label: "Flyer A4" },
};
type Pos = "haut" | "centre" | "bas";
interface Data { fmt: Fmt; pos: Pos; bgType: "couleur" | "degrade" | "image"; c1: string; c2: string; image: string; overlay: number; accent: string; light: boolean; eyebrow: string; title: string; subtitle: string; bullets: string; cta: string; footer: string; logo: string }
const THEMES = [["#0a4aa3", "#0a2a6b"], ["#111827", "#374151"], ["#7c2d12", "#b45309"], ["#14532d", "#047857"], ["#5b21b6", "#be123c"], ["#0f766e", "#0891b2"]];
const DEF: Data = { fmt: "carre", pos: "centre", bgType: "degrade", c1: "#0a4aa3", c2: "#0a2a6b", image: "", overlay: 0.35, accent: "#f5b301", light: true, eyebrow: "", title: "", subtitle: "", bullets: "", cta: "", footer: "", logo: "" };
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");

function wrap(text: string, maxChars: number): string[] {
  const out: string[] = [];
  for (const para of text.split("\n")) {
    if (!para) { out.push(""); continue; }
    let line = "";
    for (const w of para.split(/\s+/)) {
      if ((line + " " + w).trim().length > maxChars) { if (line) out.push(line); line = w; } else line = (line + " " + w).trim();
    }
    if (line) out.push(line);
  }
  return out;
}

export default function SocialVisual() {
  const [d, setD] = useState<Data>(DEF);
  useEffect(() => { setD({ ...DEF, ...load<Partial<Data>>("studio-visuel", {}) }); }, []);
  const up = (p: Partial<Data>) => { const n = { ...d, ...p }; setD(n); save("studio-visuel", n); };
  const upImg = (file: File | undefined, key: "image" | "logo") => {
    if (!file) return; const r = new FileReader();
    r.onload = () => { const img = new Image(); img.onload = () => { const max = key === "logo" ? 400 : 1600; const k = Math.min(1, max / Math.max(img.width, img.height)); const cv = document.createElement("canvas"); cv.width = img.width * k; cv.height = img.height * k; cv.getContext("2d")!.drawImage(img, 0, 0, cv.width, cv.height); up({ [key]: cv.toDataURL("image/png") } as Partial<Data>); }; img.src = r.result as string; };
    r.readAsDataURL(file);
  };

  const { w, h } = FORMATS[d.fmt];
  const pad = Math.round(w * 0.08);
  const ink = d.light ? "#ffffff" : "#111827";
  const sub = d.light ? "rgba(255,255,255,0.88)" : "#374151";
  const titleSize = Math.round(w * (d.fmt === "banniere" ? 0.07 : 0.085));
  const maxChars = Math.floor((w - pad * 2) / (titleSize * 0.52));
  const titleLines = wrap(d.title || "Votre titre ici", maxChars);
  const subLines = d.subtitle ? wrap(d.subtitle, Math.floor((w - pad * 2) / (titleSize * 0.42 * 0.5))) : [];
  const bullets = d.bullets.split("\n").map((x) => x.trim()).filter(Boolean);

  // Bloc de texte : hauteur approximative pour le positionnement vertical.
  const lh = titleSize * 1.12;
  const blockH = (d.eyebrow ? titleSize * 0.95 : 0) + titleLines.length * lh + subLines.length * titleSize * 0.62 + bullets.length * titleSize * 0.6 + (d.cta ? titleSize * 1.4 : 0);
  let y = d.pos === "haut" ? pad + titleSize : d.pos === "bas" ? h - pad - blockH : (h - blockH) / 2 + titleSize;

  const bg = d.bgType === "image" && d.image
    ? `<image href="${d.image}" x="0" y="0" width="${w}" height="${h}" preserveAspectRatio="xMidYMid slice"/><rect width="${w}" height="${h}" fill="#000" opacity="${d.overlay}"/>`
    : d.bgType === "couleur" ? `<rect width="${w}" height="${h}" fill="${d.c1}"/>`
    : `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${d.c1}"/><stop offset="1" stop-color="${d.c2}"/></linearGradient></defs><rect width="${w}" height="${h}" fill="url(#g)"/>`;

  const parts: string[] = [];
  if (d.eyebrow) { parts.push(`<text x="${pad}" y="${y}" font-size="${Math.round(titleSize * 0.34)}" font-weight="700" letter-spacing="3" fill="${d.accent}">${esc(d.eyebrow.toUpperCase())}</text>`); y += titleSize * 0.95; }
  titleLines.forEach((l) => { parts.push(`<text x="${pad}" y="${y}" font-size="${titleSize}" font-weight="800" fill="${ink}">${esc(l)}</text>`); y += lh; });
  parts.push(`<rect x="${pad}" y="${y - lh * 0.6}" width="${Math.round(w * 0.14)}" height="${Math.round(titleSize * 0.12)}" fill="${d.accent}"/>`);
  y += titleSize * 0.2;
  subLines.forEach((l) => { y += titleSize * 0.62; parts.push(`<text x="${pad}" y="${y}" font-size="${Math.round(titleSize * 0.42)}" fill="${sub}">${esc(l)}</text>`); });
  bullets.forEach((b) => { y += titleSize * 0.6; parts.push(`<text x="${pad}" y="${y}" font-size="${Math.round(titleSize * 0.4)}" fill="${sub}">• ${esc(b)}</text>`); });
  if (d.cta) { y += titleSize * 1.1; const cw = d.cta.length * titleSize * 0.3 + titleSize; parts.push(`<rect x="${pad}" y="${y - titleSize * 0.55}" rx="${titleSize * 0.4}" width="${cw}" height="${titleSize * 0.85}" fill="${d.accent}"/><text x="${pad + cw / 2}" y="${y}" text-anchor="middle" font-size="${Math.round(titleSize * 0.4)}" font-weight="700" fill="#111827">${esc(d.cta)}</text>`); }
  if (d.footer) parts.push(`<text x="${pad}" y="${h - pad * 0.6}" font-size="${Math.round(titleSize * 0.34)}" fill="${sub}">${esc(d.footer)}</text>`);
  if (d.logo) parts.push(`<image href="${d.logo}" x="${w - pad - Math.round(w * 0.16)}" y="${pad * 0.5}" width="${Math.round(w * 0.16)}" height="${Math.round(w * 0.16)}" preserveAspectRatio="xMidYMid meet"/>`);

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" font-family="Arial, Helvetica, sans-serif">${bg}${parts.join("")}</svg>`;

  const dl = () => { const img = new Image(); img.onload = () => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; cv.getContext("2d")!.drawImage(img, 0, 0); cv.toBlob((b) => b && download(b, `visuel-${d.fmt}.png`), "image/png"); }; img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg); };

  const f = (k: keyof Data, label: string, ph = "") => <label className="block"><span className="label">{label}</span><input className="field" value={d[k] as string} onChange={(e) => up({ [k]: e.target.value } as Partial<Data>)} placeholder={ph} /></label>;

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,360px)_1fr]">
      <div className="space-y-3">
        <div><p className="label">Format</p><div className="grid grid-cols-2 gap-2">{(Object.keys(FORMATS) as Fmt[]).map((k) => <button key={k} onClick={() => up({ fmt: k })} className={`rounded-lg border px-2 py-2 text-sm ${d.fmt === k ? "border-brand bg-brand-soft font-semibold text-brand-dark" : "border-line bg-white"}`}>{FORMATS[k].label}</button>)}</div></div>
        <div><p className="label">Fond</p>
          <div className="mb-2 flex gap-2">{([["degrade", "Dégradé"], ["couleur", "Couleur"], ["image", "Photo"]] as const).map(([k, l]) => <button key={k} onClick={() => up({ bgType: k })} className={`rounded-lg border px-3 py-1.5 text-sm ${d.bgType === k ? "border-brand bg-brand-soft font-semibold" : "border-line bg-white"}`}>{l}</button>)}</div>
          {d.bgType !== "image" && <div className="flex flex-wrap gap-2">{THEMES.map(([a, b]) => <button key={a} onClick={() => up({ c1: a, c2: b })} className={`h-8 w-8 rounded-full border-2 ${d.c1 === a ? "border-brand ring-2 ring-brand/30" : "border-line"}`} style={{ background: `linear-gradient(135deg,${a},${b})` }} />)}</div>}
          {d.bgType === "image" && <div><input type="file" accept="image/*" className="text-sm" onChange={(e) => upImg(e.target.files?.[0], "image")} /><label className="mt-2 block text-xs">Assombrir le fond<input type="range" min={0} max={0.7} step={0.05} value={d.overlay} onChange={(e) => up({ overlay: Number(e.target.value) })} className="w-full" /></label></div>}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div><p className="label">Position du texte</p><select className="field" value={d.pos} onChange={(e) => up({ pos: e.target.value as Pos })}><option value="haut">Haut</option><option value="centre">Centre</option><option value="bas">Bas</option></select></div>
          <div><p className="label">Texte</p><button onClick={() => up({ light: !d.light })} className="field text-left">{d.light ? "Clair (sur fond foncé)" : "Foncé (sur fond clair)"}</button></div>
        </div>
        <div><p className="label">Couleur d&apos;accent (barre, bouton)</p><div className="flex flex-wrap gap-2">{["#f5b301", "#ffffff", "#ef4444", "#22c55e", "#111827", "#0ea5e9"].map((c) => <button key={c} onClick={() => up({ accent: c })} className={`h-7 w-7 rounded-full border-2 ${d.accent === c ? "border-brand ring-2 ring-brand/30" : "border-line"}`} style={{ background: c }} />)}</div></div>
        {f("eyebrow", "Accroche (petit, en haut)", "Ex. NOUS RECRUTONS")}
        {f("title", "Titre", "Ex. Rejoignez notre équipe")}
        {f("subtitle", "Sous-titre (facultatif)")}
        <label className="block"><span className="label">Liste / points (une ligne chacun)</span><textarea className="field h-24" value={d.bullets} onChange={(e) => up({ bullets: e.target.value })} placeholder={"Infographe\nChef(fe) de Publicité\nCommunity Manager"} /></label>
        {f("cta", "Bouton d'appel (facultatif)", "Ex. Postulez au 620 00 00 00")}
        {f("footer", "Pied (contact, @page)")}
        <label className="block"><span className="label">Logo (facultatif)</span><input type="file" accept="image/*" className="text-sm" onChange={(e) => upImg(e.target.files?.[0], "logo")} />{d.logo && <button className="ml-2 text-xs underline" onClick={() => up({ logo: "" })}>Retirer</button>}</label>
      </div>
      <div className="lg:sticky lg:top-24 lg:self-start">
        <div className="mx-auto overflow-hidden rounded-xl border border-line shadow-sm" style={{ maxWidth: d.fmt === "story" || d.fmt === "flyer" ? 360 : "100%" }} dangerouslySetInnerHTML={{ __html: svg }} />
        <div className="mt-3"><button className="btn" onClick={dl}>⬇ Télécharger le visuel (PNG HD)</button></div>
        <p className="mt-2 text-xs text-muted">Astuce : la photo de fond doit être nette ; augmentez « assombrir » si le texte se lit mal.</p>
      </div>
    </div>
  );
}
