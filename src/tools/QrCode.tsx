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
  const [url, setUrl] = useState("");

  const content = build(kind, value, msg);

  useEffect(() => {
    if (!content) return setUrl("");
    QRCode.toDataURL(content, { width: 1024, margin: 2, color: { dark: color, light: "#ffffff" }, errorCorrectionLevel: "M" })
      .then(setUrl)
      .catch(() => setUrl(""));
  }, [content, color]);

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
        <label className="flex items-center gap-3">
          <span className="label mb-0">Couleur</span>
          <input type="color" value={color} onChange={(e) => setColor(e.target.value)} className="h-10 w-14 rounded border border-line" />
        </label>
      </div>

      <div className="flex flex-col items-center justify-center rounded-xl bg-paper p-6">
        {url ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={url} alt="QR code" className="w-64 max-w-full rounded-lg bg-white p-2 shadow-sm" />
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
