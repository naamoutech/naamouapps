"use client";
import { useState } from "react";

// Boîte à idées : les utilisateurs envoient remarques et propositions d'outils.
// Aucun stockage : le message part par e-mail (ou se copie). On améliore au fur et à mesure.
const DEST = "contact@naamougroup.com";

export default function Suggestions() {
  const [type, setType] = useState("Proposition d'outil");
  const [nom, setNom] = useState("");
  const [msg, setMsg] = useState("");
  const [copied, setCopied] = useState(false);
  const body = `Type : ${type}\nDe : ${nom || "Anonyme"}\n\n${msg}`;
  const mail = `mailto:${DEST}?subject=${encodeURIComponent("NaamouApps — " + type)}&body=${encodeURIComponent(body)}`;
  const copy = async () => { try { await navigator.clipboard.writeText(`${DEST}\n\n${body}`); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch { /* ignore */ } };

  return (
    <div className="mx-auto max-w-xl space-y-4">
      <div className="rounded-xl border border-line bg-brand-soft p-4 text-sm text-ink/80">
        Une idée d&apos;outil ? Une remarque ? Dites-le nous. <b>Tout ne peut pas être parfait le premier jour</b> — on améliore NaamouApps au fur et à mesure, grâce à vous.
      </div>
      <div><p className="label">Type</p><div className="flex flex-wrap gap-2">{["Proposition d'outil", "Remarque", "Problème (bug)", "Encouragement"].map((t) => <button key={t} onClick={() => setType(t)} className={`rounded-lg border px-3 py-1.5 text-sm ${type === t ? "border-brand bg-brand-soft font-semibold text-brand-dark" : "border-line bg-white"}`}>{t}</button>)}</div></div>
      <label className="block"><span className="label">Votre nom (facultatif)</span><input className="field" value={nom} onChange={(e) => setNom(e.target.value)} placeholder="Comment vous appeler" /></label>
      <label className="block"><span className="label">Votre message</span><textarea className="field h-36" value={msg} onChange={(e) => setMsg(e.target.value)} placeholder="Décrivez l'outil souhaité ou votre remarque…" /></label>
      <div className="flex flex-wrap gap-2">
        <a className={`btn ${msg.trim() ? "" : "pointer-events-none opacity-50"}`} href={mail}>Envoyer par e-mail</a>
        <button className="btn-ghost" onClick={copy} disabled={!msg.trim()}>{copied ? "✔ Copié" : "Copier le message"}</button>
      </div>
      <p className="text-xs text-muted">Votre message n&apos;est pas enregistré sur le site : il s&apos;ouvre dans votre application e-mail à destination de {DEST}. Merci !</p>
    </div>
  );
}
