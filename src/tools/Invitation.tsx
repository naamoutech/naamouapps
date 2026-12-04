"use client";
import { useState } from "react";

// Carte d'invitation (Événementiel) : page d'invitation à partager, avec RSVP,
// photos, programme, dress code et suivi des réponses. Le site autonome est servi
// à l'adresse /evenementiel/ ; cet outil l'intègre et permet de l'ouvrir et de le partager.
const PATH = "/invitation/";

export default function Invitation() {
  const [copied, setCopied] = useState(false);
  const url = typeof location !== "undefined" ? location.origin + PATH : "https://naamouapps.com" + PATH;
  const copy = async () => { try { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch { /* ignore */ } };
  const share = () => { const msg = `Vous êtes invité(e) ! Voici l'invitation : ${url}`; window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, "_blank"); };

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-line bg-brand-soft p-4">
        <p className="font-semibold text-brand-dark">Votre carte d&apos;invitation</p>
        <p className="mt-1 text-sm text-ink/80">Configurez l&apos;événement (noms, date, lieu, programme, dress code, photos, cadeau) dans l&apos;espace <b>Administration</b> ci-dessous, puis partagez le lien à vos invités. Ils confirment leur présence directement sur la page.</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <a className="btn" href={PATH} target="_blank" rel="noopener">↗ Ouvrir en plein écran</a>
          <button className="btn-ghost" onClick={share}>Partager sur WhatsApp</button>
          <button className="btn-ghost" onClick={copy}>{copied ? "✔ Lien copié" : "Copier le lien"}</button>
        </div>
        <p className="mt-2 break-all text-xs text-muted">{url}</p>
      </div>

      <div className="overflow-hidden rounded-xl border border-line shadow-sm">
        <iframe src={PATH} title="Carte d'invitation" className="h-[80vh] w-full" />
      </div>

      <p className="rounded-lg bg-amber-50 p-3 text-xs text-amber-900">
        Important : les réglages, photos et confirmations sont gardés dans le navigateur de chaque appareil. Les réponses des invités restent sur leur téléphone et ne reviennent pas automatiquement vers vous. Pour centraliser les réponses de tous les invités, un compte en ligne (Espace Pro) sera nécessaire.
      </p>
    </div>
  );
}
