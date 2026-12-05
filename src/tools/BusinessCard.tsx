"use client";
import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { load, save } from "@/lib/storage";
import { download } from "@/lib/format";
import { usePlan, isPremium } from "@/lib/plan";
import Link from "next/link";

// Carte de visite : plusieurs modèles originaux, QR vCard, export HD.
interface Card { name: string; job: string; company: string; phone: string; whatsapp: string; email: string; address: string; website: string; color: string; template: string }
const DEF: Card = { name: "", job: "", company: "", phone: "", whatsapp: "", email: "", address: "", website: "", color: "#0a4aa3", template: "classique" };
const COLORS = ["#0a4aa3", "#111827", "#14532d", "#7c2d12", "#5b21b6", "#be123c", "#b45309", "#0f766e"];

const vcard = (c: Card) => ["BEGIN:VCARD", "VERSION:3.0", `N:${c.name}`, `FN:${c.name}`, c.company && `ORG:${c.company}`, c.job && `TITLE:${c.job}`, c.phone && `TEL;TYPE=CELL:${c.phone}`, c.whatsapp && `TEL;TYPE=WhatsApp:${c.whatsapp}`, c.email && `EMAIL:${c.email}`, c.website && `URL:${c.website}`, c.address && `ADR:;;${c.address};;;;`, "END:VCARD"].filter(Boolean).join("\n");
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
const W = 1012, H = 588;

const initials = (n: string) => { const p = (n || "").trim().split(/\s+/).filter(Boolean); return ((p[0]?.[0] || "") + (p[1]?.[0] || "")).toUpperCase() || "●"; };
const nameBlock = (c: Card, x: number, y: number, nf: string, jf: string, anchor = "start") =>
  `<text x="${x}" y="${y}" text-anchor="${anchor}" font-size="46" font-weight="800" fill="${nf}">${esc(c.name || "Votre nom")}</text>
   <text x="${x}" y="${y + 44}" text-anchor="${anchor}" font-size="26" fill="${jf}">${esc(c.job || "Votre activité")}</text>
   ${c.company ? `<text x="${x}" y="${y + 82}" text-anchor="${anchor}" font-size="22" fill="${jf}" opacity="0.85">${esc(c.company)}</text>` : ""}`;
const contacts = (c: Card, x: number, y: number, fill: string, anchor = "start") => {
  const items = [c.phone && `Tél : ${c.phone}`, c.whatsapp && `WhatsApp : ${c.whatsapp}`, c.email && `Email : ${c.email}`, c.address && c.address, c.website && c.website].filter(Boolean) as string[];
  return items.map((t, i) => `<text x="${x}" y="${y + i * 42}" text-anchor="${anchor}" font-size="24" fill="${fill}">${esc(t)}</text>`).join("");
};
const qrImg = (qr: string, x: number, y: number, s = 190) => qr ? `<image x="${x}" y="${y}" width="${s}" height="${s}" href="${qr}"/>` : "";
const brand = (fill: string) => `<text x="60" y="${H - 26}" font-size="18" fill="${fill}">Carte créée avec NaamouApps</text>`;

type Tpl = { id: string; name: string; draw: (c: Card, qr: string) => string };
const TEMPLATES: Tpl[] = [
  { id: "classique", name: "Classique", draw: (c, qr) => `
    <rect width="18" height="${H}" fill="${c.color}"/><rect y="${H - 70}" width="${W}" height="70" fill="${c.color}"/>
    ${nameBlock(c, 60, 110, "#111827", c.color)}${contacts(c, 60, 300, "#374151")}${qrImg(qr, W - 250, 190)}${brand("#ffffff")}` },
  { id: "bande", name: "Bandeau", draw: (c, qr) => `
    <rect width="${W}" height="200" fill="${c.color}"/>
    ${nameBlock(c, 60, 100, "#ffffff", "rgba(255,255,255,0.9)")}${contacts(c, 60, 300, "#374151")}${qrImg(qr, W - 250, 250)}${brand("#9ca3af")}` },
  { id: "panneau", name: "Panneau", draw: (c, qr) => `
    <rect width="372" height="${H}" fill="${c.color}"/>
    <circle cx="186" cy="150" r="72" fill="rgba(255,255,255,0.18)"/><text x="186" y="172" text-anchor="middle" font-size="60" font-weight="800" fill="#ffffff">${esc(initials(c.name))}</text>
    ${nameBlock(c, 40, 300, "#ffffff", "rgba(255,255,255,0.9)")}${contacts(c, 410, 170, "#374151")}${qrImg(qr, W - 230, 350)}` },
  { id: "diagonale", name: "Diagonale", draw: (c, qr) => `
    <polygon points="0,0 ${W},0 ${W},150 0,210" fill="${c.color}"/>
    ${nameBlock(c, 60, 110, "#ffffff", "rgba(255,255,255,0.9)")}${contacts(c, 60, 300, "#374151")}${qrImg(qr, W - 250, 330)}${brand("#9ca3af")}` },
  { id: "minimal", name: "Minimal", draw: (c, qr) => `
    <rect width="${W}" height="10" fill="${c.color}"/>
    ${nameBlock(c, 60, 130, "#111827", c.color)}<rect x="60" y="210" width="220" height="5" fill="${c.color}"/>
    ${contacts(c, 60, 300, "#374151")}${qrImg(qr, W - 250, 210)}${brand("#9ca3af")}` },
  { id: "vague", name: "Vague", draw: (c, qr) => `
    <path d="M0,470 C 260,415 520,545 ${W},455 L${W},${H} L0,${H} Z" fill="${c.color}"/>
    ${nameBlock(c, 60, 110, "#111827", c.color)}${contacts(c, 60, 290, "#374151")}${qrImg(qr, W - 250, 150)}${brand("#ffffff")}` },
  { id: "coins", name: "Coins", draw: (c, qr) => `
    <polygon points="0,0 320,0 0,220" fill="${c.color}"/><polygon points="${W},${H} ${W - 320},${H} ${W},${H - 220}" fill="${c.color}"/>
    ${nameBlock(c, 70, 190, "#111827", c.color)}${contacts(c, 70, 320, "#374151")}${qrImg(qr, W - 250, 60)}` },
  { id: "cadre", name: "Cadre", draw: (c, qr) => `
    <rect x="26" y="26" width="${W - 52}" height="${H - 52}" rx="16" fill="none" stroke="${c.color}" stroke-width="6"/>
    ${nameBlock(c, W / 2, 210, "#111827", c.color, "middle")}
    ${contacts(c, W / 2, 310, "#374151", "middle")}${qrImg(qr, W / 2 - 90, 380, 170)}` },
];
const FREE_IDS = TEMPLATES.slice(0, 3).map((t) => t.id);

export default function BusinessCard() {
  const [c, setC] = useState<Card>(DEF);
  const [qr, setQr] = useState("");
  const premium = isPremium(usePlan());
  useEffect(() => { setC({ ...DEF, ...load<Partial<Card>>("carte-visite", {}) }); }, []);
  const up = (p: Partial<Card>) => { const n = { ...c, ...p }; setC(n); save("carte-visite", n); };
  useEffect(() => { QRCode.toDataURL(vcard(c), { margin: 1, width: 400, errorCorrectionLevel: "M" }).then(setQr).catch(() => setQr("")); }, [c]);

  // Gratuit : limité aux 3 premiers modèles, même si un modèle Pro était enregistré.
  const activeId = premium ? c.template : (FREE_IDS.includes(c.template) ? c.template : FREE_IDS[0]);
  const tpl = TEMPLATES.find((t) => t.id === activeId) || TEMPLATES[0];

  const svg = (scale = 1) => `<svg xmlns="http://www.w3.org/2000/svg" width="${W * scale}" height="${H * scale}" viewBox="0 0 ${W} ${H}" font-family="Arial, Helvetica, sans-serif">
    <defs><clipPath id="rc"><rect width="${W}" height="${H}" rx="28"/></clipPath></defs>
    <g clip-path="url(#rc)"><rect width="${W}" height="${H}" fill="#ffffff"/>${tpl.draw(c, qr)}</g>
    <rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="28" fill="none" stroke="#e5e7eb"/></svg>`;

  const downloadCard = () => {
    const scale = 2; // HD
    const img = new Image(); const s = svg(scale);
    img.onload = () => { const cv = document.createElement("canvas"); cv.width = W * scale; cv.height = H * scale; const x = cv.getContext("2d")!; x.drawImage(img, 0, 0, cv.width, cv.height); download(dataUrlToBlob(cv.toDataURL("image/png")), `carte-${(c.name || "visite").replace(/\s+/g, "-")}.png`); };
    img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(s);
  };
  const downloadVcf = () => download(new Blob([vcard(c)], { type: "text/vcard" }), `${(c.name || "contact").replace(/\s+/g, "-")}.vcf`);
  const field = (k: keyof Card, label: string, ph = "") => <label className="block"><span className="label">{label}</span><input className="field" value={c[k]} onChange={(e) => up({ [k]: e.target.value } as Partial<Card>)} placeholder={ph} /></label>;

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="space-y-3">
        <div>
          <p className="label">Modèle {!premium && <span className="text-xs text-muted">(3 gratuits · tous avec Pro)</span>}</p>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
            {TEMPLATES.map((t) => {
              const locked = !premium && !FREE_IDS.includes(t.id);
              const selected = activeId === t.id;
              if (locked) return (
                <Link key={t.id} href="/pro/" className="relative rounded-lg border border-line bg-paper px-2 py-3 text-center text-xs text-muted">
                  🔒 {t.name}<span className="mt-0.5 block text-[10px] font-semibold text-amber-700">Pro</span>
                </Link>
              );
              return <button key={t.id} onClick={() => up({ template: t.id })} className={`rounded-lg border px-2 py-3 text-center text-xs ${selected ? "border-brand bg-brand-soft font-semibold text-brand-dark" : "border-line bg-white"}`}>{t.name}</button>;
            })}
          </div>
        </div>
        {field("name", "Nom complet", "Ex. Nom Prénom")}
        {field("job", "Activité / fonction", "Ex. Commerçant, import-export")}
        {field("company", "Entreprise (facultatif)")}
        <div className="grid grid-cols-2 gap-3">{field("phone", "Téléphone")}{field("whatsapp", "WhatsApp")}</div>
        {field("email", "E-mail")}
        {field("address", "Adresse / ville")}
        {field("website", "Site ou page (facultatif)")}
        <div><p className="label">Couleur</p><div className="flex flex-wrap gap-2">{COLORS.map((col) => <button key={col} onClick={() => up({ color: col })} className={`h-8 w-8 rounded-full border-2 ${c.color === col ? "border-brand ring-2 ring-brand/30" : "border-line"}`} style={{ background: col }} aria-label={col} />)}</div></div>
      </div>
      <div className="lg:sticky lg:top-24 lg:self-start">
        <div className="overflow-hidden rounded-xl border border-line shadow-sm [&>svg]:block [&>svg]:h-auto [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: svg(1) }} style={{ width: "100%" }} />
        <div className="mt-3 flex flex-wrap gap-2">
          <button className="btn" onClick={downloadCard}>⬇ Carte HD (PNG)</button>
          <button className="btn-ghost" onClick={downloadVcf}>⬇ Contact (.vcf)</button>
        </div>
        <p className="mt-2 text-xs text-muted">Export haute définition (2×). Le QR enregistre vos coordonnées dans le téléphone qui le scanne.</p>
      </div>
    </div>
  );
}

function dataUrlToBlob(u: string) { const [h, b] = u.split(","); const bin = atob(b); const arr = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i); return new Blob([arr], { type: h.match(/:(.*?);/)![1] }); }
