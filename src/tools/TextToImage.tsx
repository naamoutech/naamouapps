"use client";
import { useEffect, useRef, useState } from "react";

const THEMES = {
  clair: { bg: "#ffffff", fg: "#111111", label: "Blanc" },
  sombre: { bg: "#111111", fg: "#ffffff", label: "Noir" },
  doux: { bg: "#f5f0e6", fg: "#2b2b2b", label: "Crème" },
};
type Theme = keyof typeof THEMES;

function wrap(ctx: CanvasRenderingContext2D, text: string, max: number) {
  const lines: string[] = [];
  for (const para of text.split("\n")) {
    if (!para.trim()) { lines.push(""); continue; }
    let line = "";
    for (const word of para.split(/\s+/)) {
      const test = line ? `${line} ${word}` : word;
      if (ctx.measureText(test).width > max && line) { lines.push(line); line = word; } else line = test;
    }
    lines.push(line);
  }
  return lines;
}

export default function TextToImage() {
  const [text, setText] = useState("");
  const [theme, setTheme] = useState<Theme>("clair");
  const [fontSize, setFontSize] = useState(40);
  const [signature, setSignature] = useState("");
  const ref = useRef<HTMLCanvasElement>(null);
  const [url, setUrl] = useState("");

  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const ctx = c.getContext("2d")!;
    const W = 1080, pad = 90, lh = fontSize * 1.45;
    const font = `${fontSize}px system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif`;
    ctx.font = font;
    const lines = wrap(ctx, text || "Votre texte apparaîtra ici.", W - pad * 2);
    const sigH = signature ? fontSize * 1.6 : 0;
    const H = Math.max(600, pad * 2 + lines.length * lh + sigH);
    c.width = W; c.height = H;
    const t = THEMES[theme];
    ctx.fillStyle = t.bg; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = t.fg; ctx.font = font; ctx.textBaseline = "top";
    lines.forEach((l, i) => ctx.fillText(l, pad, pad + i * lh));
    if (signature) {
      ctx.globalAlpha = 0.6;
      ctx.font = `${Math.round(fontSize * 0.6)}px system-ui, sans-serif`;
      ctx.fillText(`— ${signature}`, pad, H - pad - fontSize * 0.6);
      ctx.globalAlpha = 1;
    }
    setUrl(text ? c.toDataURL("image/png") : "");
  }, [text, theme, fontSize, signature]);

  const share = async () => {
    if (!url) return;
    const blob = await (await fetch(url)).blob();
    const file = new File([blob], "texte.png", { type: "image/png" });
    if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file] }).catch(() => {});
    else { const a = document.createElement("a"); a.href = url; a.download = "texte.png"; a.click(); }
  };

  return (
    <div className="grid gap-8 lg:grid-cols-2">
      <div className="space-y-4">
        <label className="block">
          <span className="label">Votre texte</span>
          <textarea className="field min-h-56" value={text} onChange={(e) => setText(e.target.value)} placeholder="Collez ou écrivez votre texte ici…" autoFocus />
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <p className="label">Fond</p>
            <div className="flex gap-2">
              {(Object.keys(THEMES) as Theme[]).map((k) => (
                <button key={k} onClick={() => setTheme(k)}
                  className={`flex-1 rounded-lg border px-2 py-2 text-sm font-medium ${theme === k ? "border-brand ring-2 ring-brand/30" : "border-line"}`}
                  style={{ background: THEMES[k].bg, color: THEMES[k].fg }}>{THEMES[k].label}</button>
              ))}
            </div>
          </div>
          <label>
            <span className="label">Taille du texte : {fontSize}</span>
            <input type="range" min={28} max={72} value={fontSize} onChange={(e) => setFontSize(+e.target.value)} className="w-full accent-[#0f766e]" />
          </label>
        </div>
        <label className="block">
          <span className="label">Signature (facultatif)</span>
          <input className="field" value={signature} onChange={(e) => setSignature(e.target.value)} placeholder="Votre nom ou votre boutique" />
        </label>
      </div>
      <div className="flex flex-col items-center rounded-xl bg-paper p-4">
        <canvas ref={ref} className="h-auto w-full max-w-md rounded-lg border border-line shadow-sm" />
        <div className="mt-4 flex gap-3">
          <button className="btn" disabled={!url} onClick={share}>Partager</button>
          <a className={`btn-ghost ${url ? "" : "pointer-events-none opacity-50"}`} href={url || undefined} download="texte-naamouapps.png">Télécharger</a>
        </div>
      </div>
    </div>
  );
}
