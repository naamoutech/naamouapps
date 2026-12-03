"use client";
import { useEffect, useState } from "react";
import QRCode from "qrcode";

type Kind = "lien" | "whatsapp" | "telephone" | "texte";
const KINDS: { id: Kind; label: string; placeholder: string }[] = [
  { id: "lien", label: "🔗 Lien", placeholder: "https://votre-site.com" },
  { id: "whatsapp", label: "💬 WhatsApp", placeholder: "Indicatif + numéro, ex. 221 77 000 00 00" },
  { id: "telephone", label: "📞 Téléphone", placeholder: "+225 07 00 00 00 00" },
  { id: "texte", label: "📝 Texte", placeholder: "Votre texte" },
];

const build = (kind: Kind, value: string, msg: string) => {
  const digits = value.replace(/[^\d]/g, "");
  if (kind === "whatsapp") return digits ? `https://wa.me/${digits}${msg ? `?text=${encodeURIComponent(msg)}` : ""}` : "";
  if (kind === "telephone") return digits ? `tel:+${digits}` : "";
  if (kind === "lien") return value && !/^https?:\/\//i.test(value) ? `https://${value.trim()}` : value.trim();
  return value;
};

export default function QrCode() {
  const [kind, setKind] = useState<Kind>("lien");
  const [value, setValue] = useState("");
  const [msg, setMsg] = useState("");
  const [color, setColor] = useState("#000000");
  const [bg, setBg] = useState("#ffffff");
  const [margin, setMargin] = useState(2);
  const [label, setLabel] = useState("");
  const [labelSize, setLabelSize] = useState(64);
  const [bold, setBold] = useState(true);
  const [url, setUrl] = useState("");

  const content = build(kind, value, msg);

  useEffect(() => {
    if (!content) return setUrl("");
    QRCode.toDataURL(content, { width: 1024, margin, color: { dark: color, light: bg }, errorCorrectionLevel: "M" })
      .then((qr) => {
        if (!label.trim()) return setUrl(qr);
        // Texte sous le QR code (nom de la boutique, « Scannez-moi »…)
        const img = new Image();
        img.onload = () => {
          const c = document.createElement("canvas"), g = c.getContext("2d")!, extra = Math.round(labelSize * 1.9);
          c.width = 1024; c.height = 1024 + extra;
          g.fillStyle = bg; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0);
          g.fillStyle = color; g.textAlign = "center"; g.textBaseline = "middle";
          g.font = `${bold ? "700" : "400"} ${labelSize}px system-ui, "Segoe UI", Arial, sans-serif`;
          g.fillText(label.trim(), 512, 1024 + extra / 2 - labelSize * 0.25, 980);
          setUrl(c.toDataURL("image/png"));
        };
        img.src = qr;
      })
      .catch(() => setUrl(""));
  }, [content, color, bg, margin, label, labelSize, bold]);

  return (
    <div className="grid gap-8 md:grid-cols-2">
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {KINDS.map((k) => (
            <button key={k.id} onClick={() => { setKind(k.id); setValue(""); }}
              className={`rounded-lg border px-2 py-2 text-sm font-medium ${kind === k.id ? "border-brand bg-brand-soft text-brand-dark" : "border-line bg-white"}`}>
              {k.label}
            </button>
          ))}
        </div>
        <label className="block">
          <span className="label">{kind === "whatsapp" || kind === "telephone" ? "Numéro avec l'indicatif du pays" : "Contenu"}</span>
          {kind === "texte" ? (
            <textarea className="field min-h-28" value={value} onChange={(e) => setValue(e.target.value)} placeholder={KINDS[3].placeholder} />
          ) : (
            <input className="field" value={value} onChange={(e) => setValue(e.target.value)} placeholder={KINDS.find((k) => k.id === kind)!.placeholder} autoFocus />
          )}
        </label>
        {kind === "whatsapp" && (
          <label className="block">
            <span className="label">Message déjà écrit (facultatif)</span>
            <input className="field" value={msg} onChange={(e) => setMsg(e.target.value)} placeholder="Bonjour, je viens de votre QR code" />
          </label>
        )}
        <div className="space-y-3 rounded-xl border border-line p-4">
          <p className="font-semibold">Personnaliser</p>
          <div className="flex flex-wrap items-center gap-4">
            <label className="flex items-center gap-2 text-sm">Couleur du code <input type="color" value={color} onChange={(e) => setColor(e.target.value)} className="h-10 w-14 rounded border border-line" /></label>
            <label className="flex items-center gap-2 text-sm">Fond <input type="color" value={bg} onChange={(e) => setBg(e.target.value)} className="h-10 w-14 rounded border border-line" /></label>
            <div className="flex gap-1">{[["#000000", "#ffffff"], ["#0a4aa3", "#ffffff"], ["#fe8a02", "#ffffff"], ["#ffffff", "#111111"]].map(([f, b]) => <button key={f + b} onClick={() => { setColor(f); setBg(b); }} className="h-8 w-8 rounded-full border-2 border-line" style={{ background: `linear-gradient(135deg, ${f} 50%, ${b} 50%)` }} aria-label="Couleurs" />)}</div>
          </div>
          <label className="block"><span className="label">Marge autour : {margin}</span><input type="range" min={0} max={8} value={margin} onChange={(e) => setMargin(+e.target.value)} className="w-full accent-[#0a4aa3]" /></label>
          <label className="block"><span className="label">Texte sous le QR code (facultatif)</span><input className="field" value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Ex. Scannez-moi · Boutique Fatou" /></label>
          {label && <div className="flex items-center gap-3"><label className="flex-1"><span className="label">Taille du texte : {labelSize}</span><input type="range" min={32} max={110} value={labelSize} onChange={(e) => setLabelSize(+e.target.value)} className="w-full accent-[#0a4aa3]" /></label>
            <button onClick={() => setBold(!bold)} className={`rounded-lg border px-3 py-2 font-bold ${bold ? "border-brand bg-brand-soft text-brand" : "border-line"}`}>Gras</button></div>}
          {color.toLowerCase() === bg.toLowerCase() && <p className="text-xs text-red-600">Le code et le fond ont la même couleur : le QR code sera illisible.</p>}
        </div>
      </div>

      <div className="flex flex-col items-center justify-center rounded-xl bg-paper p-6">
        {url ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={url} alt="QR code" className="w-64 max-w-full rounded-lg shadow-sm" />
            <a href={url} download="qr-code-naamouapps.png" className="btn mt-5">Télécharger le QR code</a>
            <p className="mt-2 max-w-xs break-all text-center text-xs text-muted">{content}</p>
          </>
        ) : (
          <p className="text-center text-muted">Votre QR code apparaîtra ici.</p>
        )}
      </div>
    </div>
  );
}
