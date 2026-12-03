"use client";
import { useState } from "react";

export default function WhatsappLink() {
  const [phone, setPhone] = useState("");
  const [msg, setMsg] = useState("");
  const [copied, setCopied] = useState(false);
  const digits = phone.replace(/[^\d]/g, "");
  const link = digits ? `https://wa.me/${digits}${msg ? `?text=${encodeURIComponent(msg)}` : ""}` : "";

  const copy = async () => {
    await navigator.clipboard.writeText(link).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="grid gap-8 md:grid-cols-2">
      <div className="space-y-4">
        <label className="block"><span className="label">Numéro WhatsApp avec l'indicatif du pays (ex. 224, 221, 225, 237, 234…)</span>
          <input className="field" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="224 6XX XX XX XX" autoFocus /></label>
        <label className="block"><span className="label">Message déjà écrit (facultatif)</span>
          <textarea className="field min-h-28" value={msg} onChange={(e) => setMsg(e.target.value)} placeholder="Bonjour, je souhaite commander…" /></label>
        {digits && digits.length < 8 && <p className="text-sm text-red-600">Numéro trop court : n'oubliez pas l'indicatif du pays.</p>}
      </div>
      <div className="flex flex-col justify-center rounded-xl bg-paper p-6">
        {link ? (
          <>
            <p className="label">Votre lien</p>
            <p className="break-all rounded-lg border border-line bg-white p-3 font-mono text-sm">{link}</p>
            <div className="mt-4 flex flex-wrap gap-3">
              <button className="btn" onClick={copy}>{copied ? "Copié ✓" : "Copier le lien"}</button>
              <a className="btn-ghost" href={link} target="_blank" rel="noopener noreferrer">Tester</a>
            </div>
            <p className="mt-4 text-xs text-muted">Collez ce lien dans votre bio, vos statuts ou vos publications : un clic ouvre la discussion avec vous.</p>
          </>
        ) : (
          <p className="text-center text-muted">Votre lien apparaîtra ici.</p>
        )}
      </div>
    </div>
  );
}
