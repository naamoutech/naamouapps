"use client";
import { useEffect, useMemo, useState } from "react";
import { download } from "@/lib/format";
import { load, save } from "@/lib/storage";

// Symboles originaux, dessinés sur une grille de 24 × 24
const ICONS: Record<string, { d: string; stroke?: boolean; label: string }> = {
  feuille: { label: "Feuille", d: "M5 19C5 10 11 4 20 4c0 9-6 15-15 15zM5 19l8-8" },
  goutte: { label: "Goutte", d: "M12 2.5c3.2 4.2 6.5 8 6.5 11.8a6.5 6.5 0 0 1-13 0C5.5 10.5 8.8 6.7 12 2.5z" },
  soleil: { label: "Soleil", d: "M12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10zM12 1v3M12 20v3M1 12h3M20 12h3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1", stroke: true },
  maison: { label: "Maison", d: "M2.5 11.5L12 3.5l9.5 8V21h-6.5v-6.5h-6V21H2.5z" },
  eclair: { label: "Éclair", d: "M13.5 1.5L4 14h7l-1.5 8.5L20 9.5h-7z" },
  etoile: { label: "Étoile", d: "M12 2l3 6.6 7.2.8-5.4 4.9 1.5 7.1L12 17.8l-6.3 3.6 1.5-7.1L1.8 9.4 9 8.6z" },
  bouclier: { label: "Bouclier", d: "M12 2l8.5 3v6.5c0 5.2-3.6 9.3-8.5 11-4.9-1.7-8.5-5.8-8.5-11V5z" },
  livre: { label: "Livre", d: "M3 4.5C5.5 3.5 9 3.5 12 5.5c3-2 6.5-2 9-1V19c-2.5-1-6-1-9 1-3-2-6.5-2-9-1z" },
  code: { label: "Code", d: "M8.5 6l-6 6 6 6M15.5 6l6 6-6 6M13.5 4l-3 16", stroke: true },
  bulle: { label: "Bulle", d: "M3 4h18v12H10l-5.5 4.5V16H3z" },
  avion: { label: "Avion", d: "M1.5 12.5L22.5 3l-6.5 19-3.5-7.5z" },
  vague: { label: "Vague", d: "M2 9c3-3 5-3 8 0s5 3 8 0 3-2 4-2M2 16c3-3 5-3 8 0s5 3 8 0 3-2 4-2", stroke: true },
  montagne: { label: "Montagne", d: "M1.5 20.5L9 7l4.5 7 3-4.5 6 11z" },
  coeur: { label: "Cœur", d: "M12 21s-9-5.7-9-11.5A5 5 0 0 1 12 6.6a5 5 0 0 1 9 2.9C21 15.3 12 21 12 21z" },
  couronne: { label: "Couronne", d: "M2.5 18.5L4.5 7l5 5L12 4.5l2.5 7.5 5-5 2 11.5z" },
  hexagone: { label: "Hexagone", d: "M12 1.5l9.5 5.3v10.4L12 22.5l-9.5-5.3V6.8z" },
  panier: { label: "Panier", d: "M2 8h20l-2.5 12.5h-15zM7 8l5-5.5L17 8", stroke: true },
  cible: { label: "Cible", d: "M12 2.5a9.5 9.5 0 1 1 0 19 9.5 9.5 0 0 1 0-19zM12 7.5a4.5 4.5 0 1 1 0 9 4.5 4.5 0 0 1 0-9zM12 11v2", stroke: true },
};

const FONTS = [
  { id: "sans", name: "Moderne", css: "Arial, Helvetica, sans-serif", weight: 800 },
  { id: "serif", name: "Classique", css: "Georgia, 'Times New Roman', serif", weight: 700 },
  { id: "round", name: "Arrondie", css: "'Trebuchet MS', 'Segoe UI', sans-serif", weight: 700 },
  { id: "impact", name: "Impact", css: "Impact, 'Arial Black', sans-serif", weight: 400 },
  { id: "mono", name: "Technique", css: "'Courier New', Courier, monospace", weight: 700 },
  { id: "light", name: "Fine", css: "'Segoe UI', 'Helvetica Neue', Arial, sans-serif", weight: 300 },
];
const PALETTES = [
  ["#0a4aa3", "#f59e0b"], ["#1e3a8a", "#38bdf8"], ["#7c2d12", "#fbbf24"], ["#111827", "#ef4444"],
  ["#14532d", "#84cc16"], ["#6d28d9", "#f472b6"], ["#b91c1c", "#111827"], ["#0f172a", "#a3a3a3"],
];
const LAYOUTS = [
  { id: "gauche", name: "Symbole à gauche" }, { id: "dessus", name: "Symbole au-dessus" }, { id: "badge", name: "Badge rond" },
  { id: "monogramme", name: "Monogramme" }, { id: "souligne", name: "Texte souligné" }, { id: "embleme", name: "Emblème" },
  { id: "bandeau", name: "Bandeau" }, { id: "initiale", name: "Initiale colorée" },
] as const;
type LayoutId = (typeof LAYOUTS)[number]["id"];
interface S { name: string; slogan: string; icon: string; font: string; pal: number; layout: LayoutId; upper: boolean }

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
let ctx: CanvasRenderingContext2D | null = null;
const measure = (text: string, size: number, font: string, weight: number) => {
  if (typeof document === "undefined") return text.length * size * 0.6;
  ctx = ctx || document.createElement("canvas").getContext("2d");
  ctx!.font = `${weight} ${size}px ${font}`;
  return ctx!.measureText(text).width;
};
const initials = (n: string) => n.trim().split(/\s+/).slice(0, 2).map((w) => w[0] || "").join("").toUpperCase() || "N";
const fit = (text: string, max: number, size: number, f: (typeof FONTS)[number]) => Math.min(size, (size * max) / Math.max(1, measure(text, size, f.css, f.weight)));

function icon(id: string, x: number, y: number, size: number, color: string) {
  const ic = ICONS[id] || ICONS.feuille, s = size / 24;
  return ic.stroke
    ? `<path d="${ic.d}" transform="translate(${x} ${y}) scale(${s})" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`
    : `<path d="${ic.d}" transform="translate(${x} ${y}) scale(${s})" fill="${color}"/>`;
}

// Retourne le SVG complet du logo (viewBox 600 × 360)
function buildSvg(st: S, layout: LayoutId = st.layout) {
  const f = FONTS.find((x) => x.id === st.font) || FONTS[0];
  const [c1, c2] = PALETTES[st.pal] || PALETTES[0];
  const name = (st.upper ? st.name.toUpperCase() : st.name) || "Votre marque";
  const slogan = st.slogan;
  const W = 600, H = 360;
  const t = (txt: string, x: number, y: number, size: number, fill: string, o: { anchor?: string; weight?: number; spacing?: number; font?: string } = {}) =>
    `<text x="${x}" y="${y}" font-family="${esc(o.font || f.css)}" font-weight="${o.weight ?? f.weight}" font-size="${size.toFixed(1)}" fill="${fill}" text-anchor="${o.anchor || "middle"}"${o.spacing ? ` letter-spacing="${o.spacing}"` : ""}>${esc(txt)}</text>`;
  const sl = (y: number, x = W / 2, anchor = "middle", max = 520) => slogan
    ? t(slogan.toUpperCase(), x, y, fit(slogan.toUpperCase(), max, 17, { ...f, css: "Arial, sans-serif", weight: 600 }), "#57534e", { anchor, weight: 600, spacing: 2.5, font: "Arial, Helvetica, sans-serif" }) : "";
  let body = "";

  switch (layout) {
    case "gauche": {
      const size = fit(name, 380, 64, f);
      const tw = measure(name, size, f.css, f.weight), total = 110 + 24 + tw, x0 = (W - total) / 2;
      body = `<rect x="${x0}" y="${H / 2 - 55 - (slogan ? 10 : 0)}" width="110" height="110" rx="26" fill="${c1}"/>${icon(st.icon, x0 + 25, H / 2 - 30 - (slogan ? 10 : 0), 60, "#fff")}
        ${t(name, x0 + 134, H / 2 + size * 0.33 - (slogan ? 22 : 0), size, c1, { anchor: "start" })}
        ${slogan ? sl(H / 2 + 30, x0 + 136, "start", Math.max(200, tw)) : ""}`;
      break;
    }
    case "dessus": {
      const size = fit(name, 520, 60, f);
      body = `${icon(st.icon, W / 2 - 45, 40, 90, c2)}${t(name, W / 2, 205, size, c1)}${sl(250)}`;
      break;
    }
    case "badge": {
      const size = fit(name, 500, 48, f);
      body = `<circle cx="${W / 2}" cy="110" r="78" fill="${c1}"/>${icon(st.icon, W / 2 - 40, 70, 80, "#fff")}${t(name, W / 2, 255, size, c1)}${sl(295)}`;
      break;
    }
    case "monogramme": {
      const size = fit(name, 360, 56, f);
      const tw = measure(name, size, f.css, f.weight), total = 120 + 26 + tw, x0 = (W - total) / 2, cy = H / 2 - (slogan ? 12 : 0);
      body = `<path d="M${x0 + 60} ${cy - 66}l57 33v66l-57 33-57-33v-66z" fill="${c1}"/>${t(initials(st.name), x0 + 60, cy + 17, initials(st.name).length > 1 ? 46 : 60, "#fff", { weight: 800 })}
        ${t(name, x0 + 146, cy + size * 0.33 - (slogan ? 10 : 0), size, "#1c1917", { anchor: "start" })}${slogan ? sl(cy + 38, x0 + 148, "start", Math.max(200, tw)) : ""}`;
      break;
    }
    case "souligne": {
      const size = fit(name, 520, 70, f), tw = Math.min(520, measure(name, size, f.css, f.weight));
      body = `${t(name, W / 2, 175, size, c1)}<rect x="${W / 2 - tw / 2}" y="198" width="${tw * 0.35}" height="8" rx="4" fill="${c2}"/><rect x="${W / 2 - tw / 2 + tw * 0.38}" y="198" width="${tw * 0.62}" height="8" rx="4" fill="${c1}" opacity="0.25"/>${sl(250)}`;
      break;
    }
    case "embleme": {
      const size = fit(name, 250, 40, f);
      body = `<circle cx="${W / 2}" cy="${H / 2}" r="150" fill="none" stroke="${c1}" stroke-width="6"/><circle cx="${W / 2}" cy="${H / 2}" r="136" fill="none" stroke="${c1}" stroke-width="1.5"/>
        ${icon(st.icon, W / 2 - 32, 62, 64, c2)}${t(name, W / 2, H / 2 + size * 0.35 + 10, size, c1)}
        ${slogan ? t(slogan.toUpperCase(), W / 2, H / 2 + 75, fit(slogan.toUpperCase(), 210, 14, { ...f, css: "Arial", weight: 600 }), "#57534e", { weight: 600, spacing: 2, font: "Arial, Helvetica, sans-serif" }) : ""}
        <path d="M${W / 2 - 60} ${H / 2 - 30}h120" stroke="${c2}" stroke-width="2"/>`;
      break;
    }
    case "bandeau": {
      const size = fit(name, 460, 58, f), tw = Math.min(480, measure(name, size, f.css, f.weight));
      const bw = tw + 90;
      body = `<rect x="${W / 2 - bw / 2}" y="105" width="${bw}" height="110" rx="12" fill="${c1}"/><rect x="${W / 2 - bw / 2}" y="207" width="${bw}" height="8" fill="${c2}"/>
        ${t(name, W / 2, 160 + size * 0.33, size, "#fff")}${sl(262)}`;
      break;
    }
    case "initiale": {
      const size = fit(name, 520, 76, f), first = name.slice(0, 1), rest = name.slice(1);
      body = `<text x="${W / 2}" y="${195}" font-family="${esc(f.css)}" font-weight="${f.weight}" font-size="${size.toFixed(1)}" text-anchor="middle"><tspan fill="${c2}">${esc(first)}</tspan><tspan fill="${c1}">${esc(rest)}</tspan></text>
        <circle cx="${W / 2 + Math.min(520, measure(name, size, f.css, f.weight)) / 2 + 12}" cy="${195 - 6}" r="7" fill="${c2}"/>${sl(245)}`;
      break;
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">${body}</svg>`;
}

export default function Logo() {
  const [st, setSt] = useState<S>({ name: "", slogan: "", icon: "feuille", font: "sans", pal: 0, layout: "gauche", upper: false });
  const [bg, setBg] = useState<"transparent" | "white">("transparent");
  useEffect(() => { setSt((p) => ({ ...p, ...load<Partial<S>>("logo", {}) })); }, []);
  const up = (patch: Partial<S>) => { const next = { ...st, ...patch }; setSt(next); save("logo", next); };
  const svg = useMemo(() => buildSvg(st), [st]);
  const file = (st.name || "logo").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-");

  const png = (scale = 4) => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement("canvas");
      c.width = 600 * scale; c.height = 360 * scale;
      const g = c.getContext("2d")!;
      if (bg === "white") { g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); }
      g.drawImage(img, 0, 0, c.width, c.height);
      c.toBlob((b) => b && download(b, `${file}.png`), "image/png");
    };
    img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-[360px_1fr]">
        <div className="space-y-4">
          <label className="block"><span className="label">Nom de l'entreprise</span>
            <input className="field text-lg" value={st.name} onChange={(e) => up({ name: e.target.value })} placeholder="Ex. : Kadiatou Couture" autoFocus /></label>
          <label className="block"><span className="label">Slogan (facultatif)</span>
            <input className="field" value={st.slogan} onChange={(e) => up({ slogan: e.target.value })} placeholder="Ex. : L'élégance sur mesure" /></label>
          <div>
            <p className="label">Symbole</p>
            <div className="grid grid-cols-6 gap-2">
              {Object.entries(ICONS).map(([k, v]) => (
                <button key={k} title={v.label} onClick={() => up({ icon: k })} className={`grid aspect-square place-items-center rounded-lg border ${st.icon === k ? "border-brand bg-brand-soft" : "border-line bg-white"}`}>
                  <svg viewBox="0 0 24 24" className="h-6 w-6"><path d={v.d} fill={v.stroke ? "none" : "#1c1917"} stroke={v.stroke ? "#1c1917" : "none"} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
                </button>
              ))}
            </div>
          </div>
          <div>
            <p className="label">Couleurs</p>
            <div className="flex flex-wrap gap-2">
              {PALETTES.map((p, i) => (
                <button key={i} onClick={() => up({ pal: i })} className={`flex overflow-hidden rounded-full ${st.pal === i ? "ring-2 ring-ink ring-offset-2" : ""}`} aria-label={`Palette ${i + 1}`}>
                  <span className="h-8 w-5" style={{ background: p[0] }} /><span className="h-8 w-3" style={{ background: p[1] }} />
                </button>
              ))}
            </div>
          </div>
          <div>
            <p className="label">Police</p>
            <div className="grid grid-cols-3 gap-2">
              {FONTS.map((f) => (
                <button key={f.id} onClick={() => up({ font: f.id })} className={`rounded-lg border px-2 py-2 text-sm ${st.font === f.id ? "border-brand bg-brand-soft" : "border-line bg-white"}`} style={{ fontFamily: f.css, fontWeight: f.weight }}>{f.name}</button>
              ))}
            </div>
          </div>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={st.upper} onChange={(e) => up({ upper: e.target.checked })} /> Nom en majuscules</label>
        </div>

        <div className="space-y-4">
          <div className="rounded-xl border border-line p-4" style={{ background: bg === "white" ? "#fff" : "repeating-conic-gradient(#f5f5f4 0 25%, #fff 0 50%) 0 0 / 20px 20px" }}>
            <div className="mx-auto max-w-2xl" dangerouslySetInnerHTML={{ __html: svg.replace('width="600" height="360"', 'width="100%"') }} />
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button className="btn" onClick={() => png(4)}>Télécharger en PNG (haute qualité)</button>
            <button className="btn-ghost" onClick={() => download(new Blob([svg], { type: "image/svg+xml" }), `${file}.svg`)}>Télécharger en SVG</button>
            <select className="field w-auto" value={bg} onChange={(e) => setBg(e.target.value as typeof bg)} aria-label="Fond">
              <option value="transparent">Fond transparent</option><option value="white">Fond blanc</option>
            </select>
          </div>
          <p className="text-xs text-muted">PNG 2400 × 1440 px, idéal pour les réseaux sociaux, l'impression et les factures. Le SVG s'agrandit sans perte (imprimeur, enseigne). Gratuit, sans filigrane.</p>
        </div>
      </div>

      <div>
        <h2 className="mb-3 text-lg font-bold">Modèles — cliquez pour choisir</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {LAYOUTS.map((l) => (
            <button key={l.id} onClick={() => up({ layout: l.id })} className={`rounded-xl border bg-white p-2 text-left ${st.layout === l.id ? "border-brand ring-2 ring-brand/30" : "border-line hover:border-brand"}`}>
              <div dangerouslySetInnerHTML={{ __html: buildSvg(st, l.id).replace('width="600" height="360"', 'width="100%"') }} />
              <p className="mt-1 text-center text-sm font-medium">{l.name}</p>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
