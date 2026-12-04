"use client";
import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { load, save } from "@/lib/storage";
import { download } from "@/lib/format";

// Carte de visite numérique : une carte + un QR code vCard à partager/scanner.
interface Card { name: string; job: string; company: string; phone: string; whatsapp: string; email: string; address: string; website: string; color: string }
const DEF: Card = { name: "", job: "", company: "", phone: "", whatsapp: "", email: "", address: "", website: "", color: "#0a4aa3" };
const COLORS = ["#0a4aa3", "#111827", "#14532d", "#7c2d12", "#5b21b6", "#be123c"];

const vcard = (c: Card) => ["BEGIN:VCARD", "VERSION:3.0", `N:${c.name}`, `FN:${c.name}`, c.company && `ORG:${c.company}`, c.job && `TITLE:${c.job}`, c.phone && `TEL;TYPE=CELL:${c.phone}`, c.whatsapp && `TEL;TYPE=WhatsApp:${c.whatsapp}`, c.email && `EMAIL:${c.email}`, c.website && `URL:${c.website}`, c.address && `ADR:;;${c.address};;;;`, "END:VCARD"].filter(Boolean).join("\n");
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");

export default function BusinessCard() {
  const [c, setC] = useState<Card>(DEF);
  const [qr, setQr] = useState("");
  useEffect(() => { setC({ ...DEF, ...load<Partial<Card>>("carte-visite", {}) }); }, []);
  const up = (p: Partial<Card>) => { const n = { ...c, ...p }; setC(n); save("carte-visite", n); };
  useEffect(() => { QRCode.toDataURL(vcard(c), { margin: 1, width: 400, errorCorrectionLevel: "M" }).then(setQr).catch(() => setQr("")); }, [c]);

  const svg = (scale = 1) => {
    const W = 1012, H = 588; // ~ carte 86x50mm à 300dpi
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${W * scale}" height="${H * scale}" viewBox="0 0 ${W} ${H}" font-family="Arial, Helvetica, sans-serif">
      <rect width="${W}" height="${H}" rx="28" fill="#ffffff" stroke="#e5e7eb"/>
      <rect width="18" height="${H}" fill="${c.color}"/>
      <rect x="0" y="${H - 70}" width="${W}" height="70" fill="${c.color}"/>
      <text x="60" y="110" font-size="46" font-weight="800" fill="#111827">${esc(c.name || "Votre nom")}</text>
      <text x="60" y="158" font-size="26" fill="${c.color}">${esc(c.job || "Votre activité")}</text>
      ${c.company ? `<text x="60" y="200" font-size="24" fill="#374151">${esc(c.company)}</text>` : ""}
      <g font-size="24" fill="#374151">
        ${c.phone ? `<text x="60" y="300">📞 ${esc(c.phone)}</text>` : ""}
        ${c.whatsapp ? `<text x="60" y="344">🟢 WhatsApp ${esc(c.whatsapp)}</text>` : ""}
        ${c.email ? `<text x="60" y="388">✉️ ${esc(c.email)}</text>` : ""}
        ${c.address ? `<text x="60" y="432">📍 ${esc(c.address)}</text>` : ""}
        ${c.website ? `<text x="60" y="476">🌐 ${esc(c.website)}</text>` : ""}
      </g>
      ${qr ? `<image x="${W - 250}" y="190" width="200" height="200" href="${qr}"/><text x="${W - 150}" y="416" font-size="18" fill="#6b7280" text-anchor="middle">Scannez-moi</text>` : ""}
      <text x="60" y="${H - 26}" font-size="20" fill="#ffffff">Carte créée avec NaamouApps</text>
    </svg>`;
  };

  const downloadCard = () => {
    const img = new Image(); const s = svg(1);
    img.onload = () => { const cv = document.createElement("canvas"); cv.width = 1012; cv.height = 588; cv.getContext("2d")!.drawImage(img, 0, 0); download(dataUrlToBlob(cv.toDataURL("image/png")), `carte-${(c.name || "visite").replace(/\s+/g, "-")}.png`); };
    img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(s);
  };
  const downloadVcf = () => download(new Blob([vcard(c)], { type: "text/vcard" }), `${(c.name || "contact").replace(/\s+/g, "-")}.vcf`);

  const field = (k: keyof Card, label: string, ph = "") => <label className="block"><span className="label">{label}</span><input className="field" value={c[k]} onChange={(e) => up({ [k]: e.target.value } as Partial<Card>)} placeholder={ph} /></label>;

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="space-y-3">
        {field("name", "Nom complet", "Ex. Thierno O. Diallo")}
        {field("job", "Activité / fonction", "Ex. Commerçant, import-export")}
        {field("company", "Entreprise (facultatif)")}
        <div className="grid grid-cols-2 gap-3">{field("phone", "Téléphone")}{field("whatsapp", "WhatsApp")}</div>
        {field("email", "E-mail")}
        {field("address", "Adresse / ville")}
        {field("website", "Site ou page (facultatif)")}
        <div><p className="label">Couleur</p><div className="flex gap-2">{COLORS.map((col) => <button key={col} onClick={() => up({ color: col })} className={`h-8 w-8 rounded-full border-2 ${c.color === col ? "border-brand ring-2 ring-brand/30" : "border-line"}`} style={{ background: col }} />)}</div></div>
      </div>
      <div className="lg:sticky lg:top-24 lg:self-start">
        <div className="overflow-hidden rounded-xl border border-line shadow-sm" dangerouslySetInnerHTML={{ __html: svg(1) }} style={{ width: "100%" }} />
        <div className="mt-3 flex flex-wrap gap-2">
          <button className="btn" onClick={downloadCard}>⬇ Carte en image (PNG)</button>
          <button className="btn-ghost" onClick={downloadVcf}>⬇ Contact (.vcf)</button>
        </div>
        <p className="mt-2 text-xs text-muted">Le QR code enregistre directement vos coordonnées dans le téléphone qui le scanne.</p>
      </div>
    </div>
  );
}

function dataUrlToBlob(u: string) { const [h, b] = u.split(","); const bin = atob(b); const arr = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i); return new Blob([arr], { type: h.match(/:(.*?);/)![1] }); }
