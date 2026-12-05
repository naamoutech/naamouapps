"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { API_BASE } from "@/lib/api";
import * as acc from "@/lib/account";
import type { Status } from "@/lib/account";
import { tools, categories, toolPath } from "@/lib/tools";
import { load } from "@/lib/storage";

const DAY = 86400000;

function Badge({ plan }: { plan: string }) {
  const map: Record<string, string> = { gratuit: "bg-line text-ink", pro: "bg-brand text-white", entreprise: "bg-ink text-white" };
  return <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold uppercase ${map[plan] || "bg-line"}`}>{plan}</span>;
}

export default function EspacePro() {
  const [status, setStatus] = useState<Status | null>(null);
  const [ready, setReady] = useState(false);
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [loginV, setLoginV] = useState(""); const [pass, setPass] = useState(""); const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [forgot, setForgot] = useState(false); const [rCode, setRCode] = useState(""); const [rPass, setRPass] = useState(""); const [rSent, setRSent] = useState(false);
  const [busy, setBusy] = useState(false); const [err, setErr] = useState(""); const [ok, setOk] = useState("");
  const [validateLink, setValidateLink] = useState("");
  const [recent, setRecent] = useState<string[]>([]);
  const [fav, setFav] = useState<string[]>([]);

  useEffect(() => { setStatus(acc.getStatus()); acc.refreshMe().then((s) => { if (s) setStatus(s); }).finally(() => setReady(true)); setRecent(load<string[]>("recents", [])); setFav(load<string[]>("favoris", [])); }, []);

  const emailOk = (s: string) => /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(s.trim());
  const wrap = async (fn: () => Promise<Status | null | undefined>, okMsg = "") => { setBusy(true); setErr(""); setOk(""); try { const s = await fn(); if (s) setStatus(s); if (okMsg) setOk(okMsg); } catch (e) { setErr(e instanceof Error ? e.message : "Erreur."); } finally { setBusy(false); } };
  const doAuth = () => wrap(async () => {
    if (mode === "login") return acc.login(loginV, pass);
    if (!emailOk(loginV)) throw new Error("Entrez un e-mail valide (Gmail ou e-mail d'entreprise).");
    const s = await acc.signup(loginV, pass, name);
    if (acc.lastValidateLink) setValidateLink(acc.lastValidateLink);
    return s;
  });
  const doRedeem = () => wrap(() => acc.redeem(code.trim()), "Offre activée. Merci !").then(() => setCode(""));
  const doForgot = () => wrap(async () => { if (!emailOk(loginV)) throw new Error("Entrez votre e-mail pour recevoir un code."); await acc.forgotPassword(loginV); setRSent(true); return null; }, "Si ce compte existe, un code à 6 chiffres a été envoyé à cet e-mail.");
  const doReset = () => wrap(async () => { await acc.resetPassword(loginV, rCode.trim(), rPass); setForgot(false); setRSent(false); setRCode(""); setRPass(""); setPass(""); setMode("login"); return null; }, "Mot de passe mis à jour. Connectez-vous.");
  const doLogout = () => { acc.logout(); setStatus(null); setOk(""); setErr(""); };
  const doCancel = () => {
    if (typeof window !== "undefined" && !window.confirm("Résilier votre abonnement maintenant ? Vous repassez à l'offre gratuite et perdez le temps Pro restant. Vous pourrez réactiver à tout moment avec un code.")) return;
    wrap(async () => { await acc.cancelPlan(); return null; }).then(() => { if (typeof window !== "undefined") window.location.href = "/"; });
  };

  if (!API_BASE) return (
    <div className="rounded-2xl border border-line bg-paper p-5 text-sm text-ink/80">
      <b>Espace Pro bientôt disponible.</b> Les comptes (Pro et Entreprise) s&apos;activeront dès la mise en ligne du serveur. Le reste du site est déjà 100 % utilisable, gratuitement et sans compte.
    </div>
  );

  // Connecté : compte
  if (status) {
    const until = status.proUntil || (status.inTrial ? status.trialEndsAt : null);
    return (
      <div className="rounded-2xl border border-line bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div><p className="text-sm text-muted">Connecté</p><p className="text-lg font-bold">{status.name || status.login}</p></div>
          <div className="flex items-center gap-2"><Badge plan={status.plan} />{status.isAdmin && <Link href="/tableau-de-bord/" className="rounded-lg border border-line px-3 py-1.5 text-sm font-semibold hover:bg-paper">Tableau de bord</Link>}<button onClick={doLogout} className="rounded-lg border border-red-200 px-3 py-1.5 text-sm font-semibold text-red-600 hover:bg-red-50" title="Fermer ma session">Déconnexion</button></div>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-line p-3"><p className="text-xs text-muted">Offre</p><p className="font-semibold capitalize">{status.plan}{status.inTrial ? " (essai)" : ""}</p></div>
          <div className="rounded-xl border border-line p-3"><p className="text-xs text-muted">{status.inTrial ? "Essai jusqu'au" : "Valable jusqu'au"}</p><p className="font-semibold">{until ? new Date(until).toLocaleDateString("fr-FR") : "—"}{status.inTrial ? ` · ${status.trialDaysLeft} j` : ""}</p></div>
          <div className="rounded-xl border border-line p-3"><p className="text-xs text-muted">Appareils</p><p className="font-semibold">{status.deviceCount} / {status.maxDevices}</p></div>
        </div>

        {status.isPro ? (
          <>
            <div className="mt-5 rounded-xl border border-green-200 bg-green-50 p-4">
              <p className="font-semibold text-green-800">✓ Abonnement {status.plan === "entreprise" ? "Entreprise" : "Pro"} actif</p>
              <p className="mt-1 text-sm text-green-800/90">Toutes les fonctions sont débloquées, sans publicité{until ? `, jusqu'au ${new Date(until).toLocaleDateString("fr-FR")}` : ""}.</p>
            </div>

            {/* Tuiles : état de l'abonnement et activité */}
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                ["Jours restants", status.proUntil ? String(Math.max(0, Math.ceil((new Date(status.proUntil).getTime() - Date.now()) / DAY))) : "—"],
                ["Appareils", `${status.deviceCount} / ${status.maxDevices}`],
                ["Favoris", String(fav.length)],
                ["Outils récents", String(recent.length)],
              ].map(([l, v]) => (
                <div key={l} className="rounded-xl border border-line p-3 text-center"><p className="text-2xl font-bold text-brand">{v}</p><p className="text-xs text-muted">{l}</p></div>
              ))}
            </div>

            {/* Outils récents */}
            {recent.length > 0 && (
              <div className="mt-4">
                <p className="mb-1.5 text-sm font-semibold">Vos outils récents</p>
                <div className="flex flex-wrap gap-2">
                  {recent.map((slug) => { const t = tools.find((x) => x.slug === slug); return t ? <Link key={slug} href={toolPath(t)} className="rounded-lg border border-line bg-white px-3 py-1.5 text-sm hover:border-brand hover:text-brand">{t.name}</Link> : null; })}
                </div>
              </div>
            )}

            {/* Accès rapide aux menus */}
            <div className="mt-4">
              <p className="mb-1.5 text-sm font-semibold">Accès rapide</p>
              <div className="flex flex-wrap gap-2">
                {categories.map((c) => <Link key={c.id} href={`/${c.id}/`} className="rounded-lg bg-brand-soft px-3 py-2 text-sm font-semibold text-brand-dark hover:brightness-95">{c.icon} {c.name}</Link>)}
                {status.isAdmin && <Link href="/tableau-de-bord/" className="rounded-lg bg-ink px-3 py-2 text-sm font-semibold text-white hover:brightness-110">📊 Tableau de bord</Link>}
              </div>
            </div>

            {status.plan === "entreprise" && (
              <p className="mt-4 rounded-lg bg-paper p-3 text-xs text-muted">Offre Entreprise : chaque membre a son compte et ses appareils.{status.isAdmin ? " Les statistiques d'utilisation de l'équipe et la gestion des comptes sont dans le Tableau de bord." : " Les statistiques de l'équipe sont visibles par l'administrateur du compte."}</p>
            )}

            <details className="mt-3 text-sm">
              <summary className="cursor-pointer text-muted hover:text-ink">Prolonger / renouveler avec un code</summary>
              <div className="mt-2 flex gap-2"><input className="field" value={code} onChange={(e) => setCode(e.target.value)} placeholder="Code (ex. ABCDE-12345)" /><button className="btn" disabled={busy || !code.trim()} onClick={doRedeem}>Prolonger</button></div>
            </details>

            <div className="mt-4 border-t border-line pt-3 text-right">
              <button onClick={doCancel} disabled={busy} className="text-sm font-medium text-red-600 underline hover:text-red-700" title="Repasser à l'offre gratuite">Résilier mon abonnement</button>
            </div>
          </>
        ) : (
          <div className="mt-5 rounded-xl bg-brand-soft p-4">
            <p className="font-semibold text-brand-dark">{status.inTrial ? "Essai gratuit en cours — passez à Pro" : "Activer un abonnement"}</p>
            <p className="mt-1 text-sm text-ink/80">{status.inTrial ? `Il vous reste ${status.trialDaysLeft} j d'essai. ` : ""}Payez par Mobile Money, envoyez la preuve à <a className="font-medium text-brand underline" href="mailto:contact@naamougroup.com">contact@naamougroup.com</a>, puis saisissez le code reçu.</p>
            <div className="mt-2 flex gap-2"><input className="field" value={code} onChange={(e) => setCode(e.target.value)} placeholder="Code d'activation (ex. ABCDE-12345)" /><button className="btn" disabled={busy || !code.trim()} onClick={doRedeem}>Activer</button></div>
          </div>
        )}

        {(status.devices?.length || 0) > 0 && (
          <div className="mt-5"><p className="text-sm font-semibold">Vos appareils</p>
            <div className="mt-1 space-y-1">{status.devices!.map((d) => (
              <div key={d.id} className="flex items-center justify-between rounded-lg border border-line px-3 py-2 text-sm">
                <span>{d.label || "Appareil"} {d.id === acc.thisDeviceId() && <span className="text-xs text-brand">(cet appareil)</span>}</span>
                <button className="text-xs text-red-600 underline" disabled={busy} onClick={() => wrap(() => acc.removeDevice(d.id))}>Retirer</button>
              </div>
            ))}</div>
          </div>
        )}
        {err && <p className="mt-3 text-sm text-red-600">{err}</p>}
        {ok && <p className="mt-3 text-sm text-green-700">{ok}</p>}
      </div>
    );
  }

  // Mot de passe oublié
  if (forgot) {
    return (
      <div className="mx-auto max-w-md rounded-2xl border border-line bg-white p-5 shadow-sm sm:p-6">
        <p className="mb-1 text-lg font-bold">Mot de passe oublié</p>
        <p className="mb-3 text-xs text-muted">Saisissez votre e-mail : un code à 6 chiffres vous est envoyé. Entrez-le avec votre nouveau mot de passe.</p>
        <form className="space-y-3" autoComplete="off" onSubmit={(e) => e.preventDefault()}>
          <label className="block"><span className="label">E-mail</span><input className="field" type="email" value={loginV} onChange={(e) => setLoginV(e.target.value)} placeholder="ex. vous@gmail.com" autoComplete="off" /></label>
          {!rSent ? (
            <button className="btn w-full" disabled={busy || !loginV} onClick={doForgot}>{busy ? "…" : "Recevoir un code"}</button>
          ) : (
            <>
              <label className="block"><span className="label">Code reçu (6 chiffres)</span><input className="field tracking-widest" inputMode="numeric" value={rCode} onChange={(e) => setRCode(e.target.value.replace(/\D/g, "").slice(0, 6))} placeholder="123456" autoComplete="off" /></label>
              <label className="block"><span className="label">Nouveau mot de passe</span><input className="field" type="password" value={rPass} onChange={(e) => setRPass(e.target.value)} autoComplete="new-password" /></label>
              <button className="btn w-full" disabled={busy || rCode.length < 6 || rPass.length < 6} onClick={doReset}>{busy ? "…" : "Changer mon mot de passe"}</button>
              <button type="button" className="w-full text-xs text-muted underline" onClick={doForgot}>Renvoyer un code</button>
            </>
          )}
          {err && <p className="text-sm text-red-600">{err}</p>}
          {ok && <p className="text-sm text-green-700">{ok}</p>}
        </form>
        <button type="button" className="mt-3 text-sm text-brand underline" onClick={() => { setForgot(false); setRSent(false); setRCode(""); setRPass(""); setErr(""); setOk(""); }}>← Retour à la connexion</button>
      </div>
    );
  }

  // Déconnecté : connexion / inscription
  return (
    <div className="mx-auto max-w-md rounded-2xl border border-line bg-white p-5 shadow-sm sm:p-6">
      <div className="mb-4 flex rounded-lg bg-paper p-1">
        {([["login", "Connexion"], ["signup", "Créer un compte"]] as const).map(([k, l]) => (
          <button key={k} onClick={() => { setMode(k); setErr(""); }} className={`flex-1 rounded-md py-2 text-sm font-semibold ${mode === k ? "bg-white text-brand shadow-sm" : "text-muted"}`}>{l}</button>
        ))}
      </div>
      <p className="mb-3 text-xs text-muted">Un compte sert uniquement aux offres <b>Pro</b> et <b>Entreprise</b>. Les outils gratuits ne demandent aucun compte.</p>
      <form className="space-y-3" autoComplete="off" onSubmit={(e) => e.preventDefault()}>
        {mode === "signup" && <label className="block"><span className="label">Nom / entreprise</span><input className="field" value={name} onChange={(e) => setName(e.target.value)} autoComplete="off" /></label>}
        <label className="block"><span className="label">{mode === "signup" ? "E-mail (Gmail ou entreprise)" : "E-mail"}</span><input className="field" type="email" value={loginV} onChange={(e) => setLoginV(e.target.value)} placeholder="ex. vous@gmail.com" autoComplete="off" /></label>
        <label className="block"><span className="label">Mot de passe</span><input className="field" type="password" value={pass} onChange={(e) => setPass(e.target.value)} autoComplete="new-password" /></label>
        <button className="btn w-full" disabled={busy || !loginV || !pass} onClick={doAuth}>{busy ? "…" : mode === "login" ? "Se connecter" : "Créer mon compte"}</button>
        {mode === "login" && <button type="button" className="w-full text-sm text-brand underline" onClick={() => { setForgot(true); setErr(""); setOk(""); setRSent(false); }}>Mot de passe oublié ?</button>}
        {err && <p className="text-sm text-red-600">{err}</p>}
        {validateLink && (
          <div className="rounded-lg bg-brand-soft p-3 text-sm">
            <p className="font-semibold text-brand-dark">Validez votre compte</p>
            <p className="mt-1 text-xs text-ink/80">Ouvrez ce lien pour confirmer votre compte :</p>
            <a href={validateLink} target="_blank" rel="noopener" className="mt-1 block break-all text-xs font-medium text-brand underline">{validateLink}</a>
          </div>
        )}
        {ready && mode === "signup" && <p className="text-xs text-muted">Un e-mail valide (Gmail ou entreprise) est requis. Les outils gratuits restent accessibles sans compte.</p>}
      </form>
    </div>
  );
}
