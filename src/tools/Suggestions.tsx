"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";

// Boîte à idées : le message part par e-mail vers Naamou Group, puis retour à l'accueil.
const DEST = "contact@naamougroup.com";

export default function Suggestions() {
  const router = useRouter();
  const [type, setType] = useState("Proposition d'outil");
  const [nom, setNom] = useState("");
  const [email, setEmail] = useState("");
  const [msg, setMsg] = useState("");
  const [sent, setSent] = useState(false);

  const send = () => {
    if (!msg.trim() || sent) return;
    const body = `Type : ${type}\nDe : ${nom || "Anonyme"}\nE-mail : ${email || "non fourni"}\n\n${msg}`;
    const mail = `mailto:${DEST}?subject=${encodeURIComponent("NaamouApps — " + type)}&body=${encodeURIComponent(body)}`;
    setSent(true);
    // Ouvre l'e-mail pré-adressé à Naamou Group, puis ferme le formulaire et renvoie à l'accueil.
    window.location.href = mail;
    setTimeout(() => router.push("/"), 900);
  };

  if (sent) return (
    <div className="mx-auto max-w-xl rounded-2xl border border-line bg-brand-soft p-6 text-center">
      <p className="text-4xl">🙏</p>
      <p className="mt-2 text-lg font-semibold text-brand-dark">Merci ! Votre message part vers Naamou Group.</p>
      <p className="mt-1 text-sm text-ink/80">Validez l&apos;envoi dans votre application e-mail. Retour à l&apos;accueil…</p>
    </div>
  );

  return (
    <div className="mx-auto max-w-xl space-y-4">
      <div className="rounded-xl border border-line bg-brand-soft p-4 text-sm text-ink/80">
        Une idée d&apos;outil ? Une remarque ? Dites-le nous. <b>Tout ne peut pas être parfait le premier jour</b> — on améliore NaamouApps au fur et à mesure, grâce à vous.
      </div>
      <div><p className="label">Type</p><div className="flex flex-wrap gap-2">{["Proposition d'outil", "Remarque", "Problème (bug)", "Encouragement"].map((t) => <button key={t} onClick={() => setType(t)} className={`rounded-lg border px-3 py-1.5 text-sm ${type === t ? "border-brand bg-brand-soft font-semibold text-brand-dark" : "border-line bg-white"}`}>{t}</button>)}</div></div>
      <label className="block"><span className="label">Votre nom (facultatif)</span><input className="field" value={nom} onChange={(e) => setNom(e.target.value)} placeholder="Comment vous appeler" /></label>
      <label className="block"><span className="label">Votre e-mail</span><input className="field" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="pour qu'on puisse vous répondre" /></label>
      <label className="block"><span className="label">Votre message</span><textarea className="field h-36" value={msg} onChange={(e) => setMsg(e.target.value)} placeholder="Décrivez l'outil souhaité ou votre remarque…" /></label>
      <button className="btn w-full text-base" disabled={!msg.trim()} onClick={send}>ENVOYER</button>
      <p className="text-xs text-muted">Votre message n&apos;est pas enregistré sur le site : il s&apos;ouvre dans votre application e-mail à destination de {DEST}, puis vous revenez à l&apos;accueil. Merci !</p>
    </div>
  );
}
