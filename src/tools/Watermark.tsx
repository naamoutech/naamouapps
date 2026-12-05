"use client";
import { useEffect, useRef, useState } from "react";
import { download } from "@/lib/format";

// Filigrane : ajouter un texte ou logo semi-transparent sur une photo pour la protéger. Export PNG.
type Pos = "centre" | "bas-droite" | "bas-gauche" | "haut-droite" | "haut-gauche" | "mosaique";
export default function Watermark() {
  const base = useRef<HTMLImageElement | null>(null);
  const logo = useRef<HTMLImageElement | null>(null);
  const cv = useRef<HTMLCanvasElement>(null);
  const [has, setHas] = useState(false);
  const [text, setText] = useState("© Votre marque");
  const [useLogo, setUseLogo] = useState(false);
  const [color, setColor] = useState("#ffffff");
  const [opacity, setOpacity] = useState(0.35);
  const [sizePct, setSizePct] = useState(6);
  const [pos, setPos] = useState<Pos>("mosaique");
  const [tick, setTick] = useState(0);

  const loadImg = (file: File | undefined, which: "base" | "logo") => {
    if (!file) return; const r = new FileReader();
    r.onload = () => { const img = new Image(); img.onload = () => { if (which === "base") { const max = 2200; const k = Math.min(1, max / Math.max(img.width, img.height)); const c = document.createElement("canvas"); c.width = img.width * k; c.height = img.height * k; c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height); const scaled = new Image(); scaled.onload = () => { base.current = scaled; setHas(true); setTick((t) => t + 1); }; scaled.src = c.toDataURL("image/png"); } else { logo.current = img; setUseLogo(true); setTick((t) => t + 1); } }; img.src = r.result as string; };
    r.readAsDataURL(file);
  };

  useEffect(() => {
    const c = cv.current, b = base.current; if (!c || !b) return;
    c.width = b.width; c.height = b.height; const x = c.getContext("2d")!;
    x.clearRect(0, 0, c.width, c.height); x.drawImage(b, 0, 0);
    x.globalAlpha = opacity;
    const unit = Math.round(c.width * sizePct / 100);
    const draw = (cx: number, cy: number, angle = 0) => {
      x.save(); x.translate(cx, cy); x.rotate(angle);
      if (useLogo && logo.current) { const lw = unit * 3, lh = lw * (logo.current.height / logo.current.width); x.drawImage(logo.current, -lw / 2, -lh / 2, lw, lh); }
      else { x.font = `700 ${unit}px Arial, sans-serif`; x.fillStyle = color; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(text, 0, 0); }
      x.restore();
    };
    if (pos === "mosaique") { const stepX = unit * (useLogo ? 7 : Math.max(6, text.length * 0.7)); const stepY = unit * 4; for (let yy = stepY / 2; yy < c.height + stepY; yy += stepY) for (let xx = 0; xx < c.width + stepX; xx += stepX) draw(xx + (Math.floor(yy / stepY) % 2) * stepX / 2, yy, -Math.PI / 9); }
    else { const m = unit * 1.6; const px = pos.includes("droite") ? c.width - m * 2 : pos.includes("gauche") ? m * 2 : c.width / 2; const py = pos.includes("bas") ? c.height - m : pos.includes("haut") ? m : c.height / 2; draw(px, py); }
    x.globalAlpha = 1;
  }, [has, text, useLogo, color, opacity, sizePct, pos, tick]);

  const dl = () => { cv.current!.toBlob((b) => b && download(b, "image-filigrane.png"), "image/png"); };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,340px)_minmax(0,1fr)]">
      <div className="space-y-3">
        <label className="block"><span className="label">Votre photo</span><input type="file" accept="image/*" className="text-sm" onChange={(e) => loadImg(e.target.files?.[0], "base")} /></label>
        <div><p className="label">Filigrane</p><div className="flex gap-2">{([[false, "Texte"], [true, "Logo"]] as const).map(([v, l]) => <button key={l} onClick={() => setUseLogo(v)} className={`rounded-lg border px-3 py-1.5 text-sm ${useLogo === v ? "border-brand bg-brand-soft font-semibold" : "border-line bg-white"}`}>{l}</button>)}</div></div>
        {!useLogo ? <>
          <label className="block"><span className="label">Texte</span><input className="field" value={text} onChange={(e) => setText(e.target.value)} /></label>
          <div><p className="label">Couleur</p><div className="flex gap-2">{["#ffffff", "#000000", "#f5b301", "#ef4444"].map((c) => <button key={c} onClick={() => setColor(c)} className={`h-7 w-7 rounded-full border-2 ${color === c ? "border-brand ring-2 ring-brand/30" : "border-line"}`} style={{ background: c }} />)}</div></div>
        </> : <label className="block"><span className="label">Votre logo (PNG transparent conseillé)</span><input type="file" accept="image/*" className="text-sm" onChange={(e) => loadImg(e.target.files?.[0], "logo")} /></label>}
        <label className="block"><span className="label">Transparence : {Math.round(opacity * 100)}%</span><input type="range" min={0.1} max={0.8} step={0.05} value={opacity} onChange={(e) => setOpacity(Number(e.target.value))} className="w-full" /></label>
        <label className="block"><span className="label">Taille : {sizePct}%</span><input type="range" min={3} max={14} step={1} value={sizePct} onChange={(e) => setSizePct(Number(e.target.value))} className="w-full" /></label>
        <div><p className="label">Position</p><select className="field" value={pos} onChange={(e) => setPos(e.target.value as Pos)}>{[["mosaique", "Mosaïque (couvre tout)"], ["centre", "Centre"], ["bas-droite", "Bas droite"], ["bas-gauche", "Bas gauche"], ["haut-droite", "Haut droite"], ["haut-gauche", "Haut gauche"]].map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></div>
      </div>
      <div className="lg:sticky lg:top-24 lg:self-start">
        {has ? <canvas ref={cv} className="w-full rounded-xl border border-line shadow-sm" /> : <div className="flex h-60 items-center justify-center rounded-xl border border-dashed border-line text-muted">Ajoutez une photo pour commencer</div>}
        {has && <div className="mt-3"><button className="btn" onClick={dl}>⬇ Télécharger la photo filigranée</button></div>}
        <p className="mt-2 text-xs text-muted">La mosaïque est la plus difficile à retirer. Tout se fait dans votre appareil.</p>
      </div>
    </div>
  );
}
