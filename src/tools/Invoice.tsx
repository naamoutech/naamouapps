"use client";
import { useEffect, useState } from "react";
import { download, num } from "@/lib/format";
import { load, save } from "@/lib/storage";

interface Line { label: string; qty: string; price: string }
interface Seller { name: string; address: string; phone: string; email: string; nif: string }

// Espaces ordinaires (les espaces fines ne passent pas dans la police du PDF)
const fmt = (v: number) => new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 2 }).format(v).replace(/[  ]/g, " ");
const today = () => new Date().toISOString().slice(0, 10);

export default function Invoice() {
  const [type, setType] = useState<"FACTURE" | "DEVIS">("FACTURE");
  const [seller, setSeller] = useState<Seller>({ name: "", address: "", phone: "", email: "", nif: "" });
  const [client, setClient] = useState({ name: "", address: "", phone: "" });
  const [number, setNumber] = useState("");
  const [date, setDate] = useState(today());
  const [currency, setCurrency] = useState("GNF");
  const [vat, setVat] = useState("0");
  const [lines, setLines] = useState<Line[]>([{ label: "", qty: "1", price: "" }]);
  const [note, setNote] = useState("Merci pour votre confiance.");
  const [logo, setLogo] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setSeller(load("vendeur", seller));
    const n = load<number>("facture-num", 0) + 1;
    setNumber(`${new Date().getFullYear()}-${String(n).padStart(3, "0")}`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const setS = (k: keyof Seller, v: string) => { const next = { ...seller, [k]: v }; setSeller(next); save("vendeur", next); };
  const setL = (i: number, k: keyof Line, v: string) => setLines(lines.map((l, j) => (j === i ? { ...l, [k]: v } : l)));

  const subtotal = lines.reduce((s, l) => s + num(l.qty) * num(l.price), 0);
  const tax = subtotal * num(vat) / 100;
  const total = subtotal + tax;

  const generate = async () => {
    setBusy(true);
    try {
      const { PDFDocument, StandardFonts, rgb } = await import("pdf-lib");
      const doc = await PDFDocument.create();
      const page = doc.addPage([595.28, 841.89]);
      const font = await doc.embedFont(StandardFonts.Helvetica);
      const bold = await doc.embedFont(StandardFonts.HelveticaBold);
      const brand = rgb(0.06, 0.46, 0.43), gray = rgb(0.35, 0.33, 0.31), black = rgb(0.1, 0.1, 0.1);
      const clean = (s: string) => s.replace(/[^\x20-\x7E -ÿ€]/g, "");
      const text = (s: string, x: number, y: number, o: { size?: number; f?: typeof font; color?: typeof black; right?: boolean } = {}) => {
        const size = o.size ?? 10, f = o.f ?? font, t = clean(s);
        page.drawText(t, { x: o.right ? x - f.widthOfTextAtSize(t, size) : x, y, size, font: f, color: o.color ?? black });
      };
      const L = 50, R = 545;
      let y = 790;
      if (logo) {
        const bytes = await logo.arrayBuffer();
        const img = logo.type.includes("png") ? await doc.embedPng(bytes) : await doc.embedJpg(bytes);
        const s = Math.min(120 / img.width, 60 / img.height);
        page.drawImage(img, { x: L, y: y - img.height * s + 10, width: img.width * s, height: img.height * s });
        y -= 70;
      }
      text(seller.name || "Votre entreprise", L, y, { size: 14, f: bold });
      [seller.address, seller.phone, seller.email, seller.nif && `NIF : ${seller.nif}`].filter(Boolean).forEach((v, i) => text(v as string, L, y - 16 - i * 13, { color: gray }));
      text(type, R, 790, { size: 22, f: bold, color: brand, right: true });
      text(`N° ${number}`, R, 768, { right: true });
      text(`Date : ${date.split("-").reverse().join("/")}`, R, 754, { right: true });

      y = Math.min(y - 90, 680);
      text(type === "FACTURE" ? "Facturé à" : "Devis pour", L, y, { f: bold, color: brand });
      [client.name, client.address, client.phone].filter(Boolean).forEach((v, i) => text(v, L, y - 15 - i * 13, { f: i === 0 ? bold : font }));

      y -= 80;
      page.drawRectangle({ x: L, y: y - 6, width: R - L, height: 22, color: brand });
      const white = rgb(1, 1, 1);
      text("Désignation", L + 8, y, { f: bold, color: white });
      text("Qté", 360, y, { f: bold, color: white, right: true });
      text(`Prix unitaire`, 455, y, { f: bold, color: white, right: true });
      text(`Montant`, R - 8, y, { f: bold, color: white, right: true });
      y -= 24;
      for (const l of lines.filter((l) => l.label || num(l.price))) {
        text(l.label.slice(0, 55), L + 8, y);
        text(fmt(num(l.qty)), 360, y, { right: true });
        text(fmt(num(l.price)), 455, y, { right: true });
        text(fmt(num(l.qty) * num(l.price)), R - 8, y, { right: true });
        page.drawLine({ start: { x: L, y: y - 7 }, end: { x: R, y: y - 7 }, thickness: 0.5, color: rgb(0.9, 0.9, 0.89) });
        y -= 20;
        if (y < 160) break;
      }
      y -= 10;
      const row = (label: string, v: number, strong = false) => {
        text(label, 420, y, { f: strong ? bold : font, right: true });
        text(`${fmt(v)} ${currency}`, R - 8, y, { f: strong ? bold : font, size: strong ? 12 : 10, right: true });
        y -= strong ? 22 : 16;
      };
      if (num(vat) > 0) { row("Total HT", subtotal); row(`TVA ${fmt(num(vat))} %`, tax); }
      row(num(vat) > 0 ? "Total TTC" : "Total", total, true);
      if (note) text(note, L, 90, { color: gray });
      text("Document créé avec naamouapps.com", L, 40, { size: 8, color: gray });

      download(new Blob([new Uint8Array(await doc.save())], { type: "application/pdf" }), `${type.toLowerCase()}-${number}.pdf`);
      const n = parseInt(number.split("-").pop() || "0", 10);
      if (n) save("facture-num", n);
    } finally { setBusy(false); }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <div className="grid grid-cols-2 gap-1 rounded-lg bg-paper p-1">
          {(["FACTURE", "DEVIS"] as const).map((t) => (
            <button key={t} onClick={() => setType(t)} className={`rounded-md px-4 py-2 font-semibold ${type === t ? "bg-white text-brand shadow-sm" : "text-muted"}`}>{t === "FACTURE" ? "Facture" : "Devis"}</button>
          ))}
        </div>
        <input className="field w-36" value={number} onChange={(e) => setNumber(e.target.value)} aria-label="Numéro" />
        <input className="field w-44" type="date" value={date} onChange={(e) => setDate(e.target.value)} aria-label="Date" />
        <select className="field w-28" value={currency} onChange={(e) => setCurrency(e.target.value)} aria-label="Monnaie">
          {["GNF", "EUR", "USD", "CNY", "XOF"].map((c) => <option key={c}>{c}</option>)}
        </select>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <fieldset className="space-y-2 rounded-lg border border-line p-4">
          <legend className="px-1 font-semibold">Votre entreprise <span className="text-xs font-normal text-muted">(gardé pour la prochaine fois)</span></legend>
          <input className="field" placeholder="Nom de l'entreprise" value={seller.name} onChange={(e) => setS("name", e.target.value)} />
          <input className="field" placeholder="Adresse" value={seller.address} onChange={(e) => setS("address", e.target.value)} />
          <div className="grid grid-cols-2 gap-2">
            <input className="field" placeholder="Téléphone" value={seller.phone} onChange={(e) => setS("phone", e.target.value)} />
            <input className="field" placeholder="E-mail" value={seller.email} onChange={(e) => setS("email", e.target.value)} />
          </div>
          <input className="field" placeholder="NIF / RCCM (facultatif)" value={seller.nif} onChange={(e) => setS("nif", e.target.value)} />
          <label className="block text-sm text-muted">Logo (facultatif) : <input type="file" accept="image/png,image/jpeg" onChange={(e) => setLogo(e.target.files?.[0] ?? null)} className="mt-1 block text-sm" /></label>
        </fieldset>
        <fieldset className="space-y-2 rounded-lg border border-line p-4">
          <legend className="px-1 font-semibold">Client</legend>
          <input className="field" placeholder="Nom du client" value={client.name} onChange={(e) => setClient({ ...client, name: e.target.value })} />
          <input className="field" placeholder="Adresse" value={client.address} onChange={(e) => setClient({ ...client, address: e.target.value })} />
          <input className="field" placeholder="Téléphone" value={client.phone} onChange={(e) => setClient({ ...client, phone: e.target.value })} />
        </fieldset>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[560px] text-sm">
          <thead><tr className="text-left text-muted"><th className="pb-2">Désignation</th><th className="w-24 pb-2">Qté</th><th className="w-36 pb-2">Prix unitaire</th><th className="w-32 pb-2 text-right">Montant</th><th className="w-8"></th></tr></thead>
          <tbody>
            {lines.map((l, i) => (
              <tr key={i}>
                <td className="py-1 pr-2"><input className="field" value={l.label} onChange={(e) => setL(i, "label", e.target.value)} placeholder="Article ou service" /></td>
                <td className="py-1 pr-2"><input className="field" inputMode="decimal" value={l.qty} onChange={(e) => setL(i, "qty", e.target.value)} /></td>
                <td className="py-1 pr-2"><input className="field" inputMode="decimal" value={l.price} onChange={(e) => setL(i, "price", e.target.value)} /></td>
                <td className="py-1 text-right font-medium">{fmt(num(l.qty) * num(l.price))}</td>
                <td className="py-1 text-center"><button onClick={() => setLines(lines.length > 1 ? lines.filter((_, j) => j !== i) : lines)} className="text-muted hover:text-red-600" aria-label="Supprimer la ligne">✕</button></td>
              </tr>
            ))}
          </tbody>
        </table>
        <button className="btn-ghost mt-2 text-sm" onClick={() => setLines([...lines, { label: "", qty: "1", price: "" }])}>+ Ajouter une ligne</button>
      </div>

      <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <div className="flex-1 space-y-2">
          <label className="block"><span className="label">TVA (%) — mettez 0 si non applicable</span>
            <input className="field w-32" inputMode="decimal" value={vat} onChange={(e) => setVat(e.target.value)} /></label>
          <label className="block"><span className="label">Note en bas de page</span>
            <input className="field" value={note} onChange={(e) => setNote(e.target.value)} /></label>
        </div>
        <div className="rounded-xl bg-brand-soft p-5 md:w-80">
          {num(vat) > 0 && <>
            <p className="flex justify-between text-sm"><span>Total HT</span><span>{fmt(subtotal)} {currency}</span></p>
            <p className="flex justify-between text-sm"><span>TVA</span><span>{fmt(tax)} {currency}</span></p>
          </>}
          <p className="mt-1 flex justify-between text-xl font-bold text-brand-dark"><span>Total</span><span>{fmt(total)} {currency}</span></p>
          <button className="btn mt-4 w-full" disabled={busy || total <= 0} onClick={generate}>{busy ? "Création…" : "Télécharger le PDF"}</button>
        </div>
      </div>
      <p className="text-xs text-muted">🔒 Tout reste dans votre appareil. Pour gérer vos clients et suivre vos paiements, l'Espace Pro arrive bientôt.</p>
    </div>
  );
}
