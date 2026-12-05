"use client";
import { useEffect, useRef, useState } from "react";
import { API_BASE } from "@/lib/api";
import { tools } from "@/lib/tools";

interface Stats { days: number; visitors: number; pageViews: number; byDay: { day: string; views: number; visitors: number }[]; topTools: { path: string; views: number }[]; topPages: { path: string; views: number }[]; devices: { device: string; cnt: number }[] }
interface Msg { id: number; type: string; name: string; email: string; message: string; created_at: string }
interface Code { code: string; months: number; note: string; plan?: string; created_at: string; used_by: number | null; used_at: string | null }
interface User { id: number; login: string; name: string; plan: string; validated: boolean; state?: string; created_at: string; trial_ends_at: string; pro_until: string | null }
interface Promo { id: number; text: string; link: string; price?: string; old_price?: string; cta?: string; active: boolean }
const toolName = (slug: string) => tools.find((t) => t.slug === slug)?.name || slug;

function Bars({ rows, label }: { rows: { name: string; v: number }[]; label: string }) {
  const max = Math.max(1, ...rows.map((r) => r.v));
  return (
    <div><p className="mb-1 text-sm font-semibold">{label}</p>
      <div className="space-y-1">{rows.length === 0 ? <p className="text-sm text-muted">Aucune donnée.</p> : rows.map((r) => (
        <div key={r.name} className="flex items-center gap-2 text-sm">
          <span className="w-40 shrink-0 truncate" title={r.name}>{r.name}</span>
          <div className="h-4 flex-1 rounded bg-paper"><div className="h-4 rounded bg-brand" style={{ width: `${(r.v / max) * 100}%` }} /></div>
          <span className="w-12 shrink-0 text-right tabular-nums">{r.v}</span>
        </div>
      ))}</div>
    </div>
  );
}

export default function Dashboard() {
  const [base, setBase] = useState(API_BASE);
  const [key, setKey] = useState("");
  const [days, setDays] = useState(30);
  const [data, setData] = useState<Stats | null>(null);
  const [msgs, setMsgs] = useState<Msg[] | null>(null);
  const [codes, setCodes] = useState<Code[] | null>(null);
  const [fresh, setFresh] = useState<string[]>([]);
  const [g, setG] = useState({ plan: "pro", months: 1, count: 5, note: "" });
  const [fe, setFe] = useState({ email: "", plan: "pro", months: 1 });
  const [users, setUsers] = useState<User[] | null>(null);
  const [am, setAm] = useState(1);
  const [promos, setPromos] = useState<Promo[] | null>(null);
  const [resets, setResets] = useState<{ login: string; name?: string; reset_code: string; reset_expires: string }[]>([]);
  const [resetEmail, setResetEmail] = useState("");
  const [np, setNp] = useState({ text: "", link: "", price: "", old_price: "", cta: "" });
  const [state, setState] = useState<"idle" | "loading" | "error">("idle");
  const [err, setErr] = useState("");
  const baseRef = useRef(base); const keyRef = useRef(key);
  useEffect(() => { baseRef.current = base; }, [base]);
  useEffect(() => { keyRef.current = key; }, [key]);

  // Restaure la session admin et se reconnecte automatiquement au rechargement
  useEffect(() => { try { const c = JSON.parse(localStorage.getItem("naamouapps:admincfg") || "{}"); if (c.base) setBase(c.base); if (c.key) setKey(c.key); if (c.base && c.key) load(c.base, c.key); } catch { /* */ } }, []);

  const logoutAdmin = () => { try { localStorage.removeItem("naamouapps:admincfg"); } catch { /* */ } setKey(""); setData(null); setState("idle"); setErr(""); };
  const load = async (b0?: string, k0?: string) => {
    const base = b0 ?? baseRef.current, key = k0 ?? keyRef.current;
    if (!base || !key) { setState("error"); setErr("Renseignez l'adresse de l'API et la clé admin."); return; }
    setState("loading"); setErr("");
    try {
      localStorage.setItem("naamouapps:admincfg", JSON.stringify({ base, key }));
      const b2 = base.replace(/\/$/, "");
      const r = await fetch(b2 + "/admin/analytics?days=" + days, { headers: { "x-admin-key": key } });
      if (!r.ok) throw new Error(r.status === 403 ? "Clé admin incorrecte." : "Serveur injoignable (code " + r.status + ").");
      setData(await r.json());
      const rf = await fetch(b2 + "/admin/feedback", { headers: { "x-admin-key": key } });
      if (rf.ok) { const d = await rf.json(); setMsgs(Array.isArray(d.feedback) ? d.feedback : []); }
      const rc = await fetch(b2 + "/admin/codes", { headers: { "x-admin-key": key } });
      if (rc.ok) { const d = await rc.json(); setCodes(Array.isArray(d.codes) ? d.codes : []); }
      const ru = await fetch(b2 + "/admin/users", { headers: { "x-admin-key": key } });
      if (ru.ok) { const d = await ru.json(); setUsers(Array.isArray(d.users) ? d.users : []); }
      const rp = await fetch(b2 + "/admin/promos", { headers: { "x-admin-key": key } });
      if (rp.ok) { const d = await rp.json(); setPromos(Array.isArray(d.promos) ? d.promos : []); }
      const rr = await fetch(b2 + "/admin/resets", { headers: { "x-admin-key": key } });
      if (rr.ok) { const d = await rr.json(); setResets(Array.isArray(d.resets) ? d.resets : []); }
      setState("idle");
    } catch (e) { setState("error"); setErr(e instanceof Error ? e.message : "Erreur. Vérifiez que le serveur (VPS) est en ligne."); }
  };

  const reloadUsers = async () => {
    const b2 = base.replace(/\/$/, "");
    const ru = await fetch(b2 + "/admin/users", { headers: { "x-admin-key": key } });
    if (ru.ok) { const d = await ru.json(); setUsers(Array.isArray(d.users) ? d.users : []); }
  };
  const validateUser = async (id: number) => {
    const b2 = base.replace(/\/$/, "");
    await fetch(b2 + `/admin/users/${id}/validate`, { method: "POST", headers: { "x-admin-key": key } });
    reloadUsers();
  };
  const activateUser = async (id: number, plan: string, months: number) => {
    const b2 = base.replace(/\/$/, "");
    await fetch(b2 + `/admin/users/${id}/plan`, { method: "POST", headers: { "x-admin-key": key, "Content-Type": "application/json" }, body: JSON.stringify({ plan, months }) });
    reloadUsers();
  };
  const setUserState = async (id: number, state: string) => {
    const b2 = base.replace(/\/$/, "");
    await fetch(b2 + `/admin/users/${id}/state`, { method: "POST", headers: { "x-admin-key": key, "Content-Type": "application/json" }, body: JSON.stringify({ state }) });
    reloadUsers();
  };
  const rejectUser = async (id: number, label: string) => {
    if (typeof window !== "undefined" && !window.confirm(`Rejeter (supprimer) le compte « ${label} » ? Cette action est définitive.`)) return;
    const b2 = base.replace(/\/$/, "");
    const r = await fetch(b2 + `/admin/users/${id}`, { method: "DELETE", headers: { "x-admin-key": key } });
    if (!r.ok) { setErr("Impossible de rejeter ce compte (administrateur ?)."); setState("error"); return; }
    reloadUsers();
  };

  const genCodes = async () => {
    if (!base || !key) return;
    try {
      const b2 = base.replace(/\/$/, "");
      const r = await fetch(b2 + "/admin/codes", { method: "POST", headers: { "x-admin-key": key, "Content-Type": "application/json" }, body: JSON.stringify(g) });
      if (!r.ok) { setErr("Échec de la génération des codes."); setState("error"); return; }
      const d = await r.json(); setFresh(Array.isArray(d.codes) ? d.codes : []);
      const rc = await fetch(b2 + "/admin/codes", { headers: { "x-admin-key": key } });
      if (rc.ok) { const dd = await rc.json(); setCodes(Array.isArray(dd.codes) ? dd.codes : []); }
    } catch { setErr("Serveur injoignable."); setState("error"); }
  };
  const copyFresh = () => { navigator.clipboard?.writeText(fresh.join("\n")).catch(() => {}); };
  const genForEmail = async () => {
    if (!base || !key || !fe.email.trim()) return;
    try {
      const b2 = base.replace(/\/$/, "");
      const body = { plan: fe.plan, months: fe.months, count: 1, note: fe.email.trim() };
      const r = await fetch(b2 + "/admin/codes", { method: "POST", headers: { "x-admin-key": key, "Content-Type": "application/json" }, body: JSON.stringify(body) });
      if (!r.ok) { setErr("Échec de la génération du code."); setState("error"); return; }
      const d = await r.json(); setFresh(Array.isArray(d.codes) ? d.codes : []);
      const rc = await fetch(b2 + "/admin/codes", { headers: { "x-admin-key": key } });
      if (rc.ok) { const dd = await rc.json(); setCodes(Array.isArray(dd.codes) ? dd.codes : []); }
      setFe({ ...fe, email: "" });
    } catch { setErr("Serveur injoignable."); setState("error"); }
  };

  const reloadPromos = async () => { const b2 = base.replace(/\/$/, ""); const r = await fetch(b2 + "/admin/promos", { headers: { "x-admin-key": key } }); if (r.ok) { const d = await r.json(); setPromos(Array.isArray(d.promos) ? d.promos : []); } };
  const addPromo = async () => {
    if (!np.text.trim()) return;
    const b2 = base.replace(/\/$/, "");
    await fetch(b2 + "/admin/promos", { method: "POST", headers: { "x-admin-key": key, "Content-Type": "application/json" }, body: JSON.stringify(np) });
    setNp({ text: "", link: "", price: "", old_price: "", cta: "" }); reloadPromos();
  };
  const reloadResets = async () => { const b2 = base.replace(/\/$/, ""); const r = await fetch(b2 + "/admin/resets", { headers: { "x-admin-key": key } }); if (r.ok) { const d = await r.json(); setResets(Array.isArray(d.resets) ? d.resets : []); } };
  const genResetCode = async () => {
    if (!resetEmail.trim()) return;
    const b2 = base.replace(/\/$/, "");
    const r = await fetch(b2 + "/admin/reset-code", { method: "POST", headers: { "x-admin-key": key, "Content-Type": "application/json" }, body: JSON.stringify({ login: resetEmail.trim() }) });
    if (!r.ok) { setErr("Aucun compte avec cet e-mail."); setState("error"); return; }
    setResetEmail(""); reloadResets();
  };
  const togglePromo = async (id: number) => { const b2 = base.replace(/\/$/, ""); await fetch(b2 + `/admin/promos/${id}/toggle`, { method: "POST", headers: { "x-admin-key": key } }); reloadPromos(); };
  const delPromo = async (id: number) => { const b2 = base.replace(/\/$/, ""); await fetch(b2 + `/admin/promos/${id}`, { method: "DELETE", headers: { "x-admin-key": key } }); reloadPromos(); };

  const devMobile = data?.devices.find((d) => d.device === "mobile")?.cnt || 0;
  const devDesktop = data?.devices.find((d) => d.device === "desktop")?.cnt || 0;
  const devTotal = devMobile + devDesktop || 1;

  return (
    <div className="space-y-5">
      <div className="rounded-xl border border-line bg-paper p-4">
        <p className="mb-2 text-sm font-semibold">Connexion au tableau de bord (réservé à l&apos;administrateur)</p>
        <div className="grid gap-2 sm:grid-cols-[1fr_1fr_auto_auto]">
          <input className="field" value={base} onChange={(e) => setBase(e.target.value)} placeholder="https://api.naamouapps.com" />
          <input className="field" type="password" value={key} onChange={(e) => setKey(e.target.value)} placeholder="Clé admin (ADMIN_KEY)" />
          <select className="field" value={days} onChange={(e) => setDays(Number(e.target.value))}>{[7, 30, 90].map((d) => <option key={d} value={d}>{d} jours</option>)}</select>
          <button className="btn" onClick={() => load()}>{state === "loading" ? "…" : "Se connecter"}</button>
        </div>
        {data && <p className="mt-2 text-xs text-muted">Session admin active — vous restez connecté après un rechargement. <button onClick={logoutAdmin} className="font-semibold text-red-600 underline">Se déconnecter</button></p>}
        {state === "error" && <p className="mt-2 text-sm text-red-600">{err}</p>}
        {!API_BASE && <p className="mt-2 text-xs text-muted">Astuce : la mesure commence à collecter une fois l&apos;Espace Pro installé sur ton VPS et l&apos;adresse de l&apos;API renseignée au déploiement. En attendant, les visiteurs sont visibles dans ton hPanel Hostinger.</p>}
      </div>

      {state === "loading" && <p className="text-muted">Chargement…</p>}
      {data && (
        <>
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-line p-4"><div className="text-3xl font-bold text-brand">{data.visitors}</div><div className="text-sm text-muted">Visiteurs ({data.days} j)</div></div>
            <div className="rounded-xl border border-line p-4"><div className="text-3xl font-bold text-brand">{data.pageViews}</div><div className="text-sm text-muted">Pages vues</div></div>
            <div className="rounded-xl border border-line p-4"><div className="text-sm font-semibold">Appareils</div><div className="mt-1 text-sm">📱 Mobile : {Math.round(devMobile / devTotal * 100)}% · 💻 Ordinateur : {Math.round(devDesktop / devTotal * 100)}%</div></div>
          </div>
          <Bars label="Outils les plus utilisés" rows={data.topTools.map((t) => ({ name: toolName(t.path), v: Number(t.views) }))} />
          <Bars label="Pages les plus vues" rows={data.topPages.map((t) => ({ name: t.path, v: Number(t.views) }))} />
          <Bars label={`Activité par jour (${data.days} j)`} rows={data.byDay.map((d) => ({ name: d.day, v: Number(d.views) }))} />
        </>
      )}

      {data && (
        <div className="rounded-xl border border-line p-4">
          <p className="mb-2 text-sm font-semibold">🔑 Codes d&apos;activation Pro</p>
          <div className="grid gap-2 sm:grid-cols-[auto_auto_auto_1fr_auto]">
            <select className="field" value={g.plan} onChange={(e) => setG({ ...g, plan: e.target.value })}><option value="pro">Pro</option><option value="entreprise">Entreprise</option></select>
            <select className="field" value={g.months} onChange={(e) => setG({ ...g, months: Number(e.target.value) })}>{[1, 3, 6, 12].map((m) => <option key={m} value={m}>{m} mois</option>)}</select>
            <input className="field" type="number" min={1} max={50} value={g.count} onChange={(e) => setG({ ...g, count: Math.max(1, Math.min(50, Number(e.target.value))) })} aria-label="Nombre de codes" />
            <input className="field" value={g.note} onChange={(e) => setG({ ...g, note: e.target.value })} placeholder="Note (ex. client, campagne) — facultatif" />
            <button className="btn" onClick={genCodes}>Générer</button>
          </div>

          {/* Code pour un utilisateur précis (email) */}
          <div className="mt-3 border-t border-line pt-3">
            <p className="mb-1.5 text-sm font-semibold">👤 Code pour un utilisateur (email)</p>
            <div className="grid gap-2 sm:grid-cols-[1fr_auto_auto_auto]">
              <input className="field" type="email" value={fe.email} onChange={(e) => setFe({ ...fe, email: e.target.value })} placeholder="Email du client (ex. client@gmail.com)" />
              <select className="field" value={fe.plan} onChange={(e) => setFe({ ...fe, plan: e.target.value })}><option value="pro">Pro</option><option value="entreprise">Entreprise</option></select>
              <select className="field" value={fe.months} onChange={(e) => setFe({ ...fe, months: Number(e.target.value) })}>{[1, 3, 6, 12].map((m) => <option key={m} value={m}>{m} mois</option>)}</select>
              <button className="btn" disabled={!fe.email.trim()} onClick={genForEmail}>Générer le code</button>
            </div>
            <p className="mt-1 text-xs text-muted">Génère 1 code rattaché à cet email (visible dans la note). Copie-le et envoie-le au client ; il le saisit dans son Espace Pro pour activer.</p>
          </div>

          {fresh.length > 0 && (
            <div className="mt-3 rounded-lg bg-brand-soft p-3">
              <div className="mb-2 flex items-center justify-between"><span className="text-sm font-semibold text-brand-dark">{fresh.length} code(s) généré(s) — à remettre aux clients après paiement</span><button className="btn-ghost text-sm" onClick={copyFresh}>📋 Tout copier</button></div>
              <div className="flex flex-wrap gap-2">{fresh.map((c) => <span key={c} className="rounded bg-white px-2 py-1 font-mono text-sm font-bold tracking-wider">{c}</span>)}</div>
            </div>
          )}
          {codes && codes.length > 0 && (
            <div className="mt-3 max-h-64 overflow-auto rounded-lg border border-line">
              <table className="w-full text-sm">
                <thead className="sticky top-0 bg-paper text-left text-muted"><tr><th className="p-2">Code</th><th className="p-2">Offre</th><th className="p-2">Durée</th><th className="p-2">État</th></tr></thead>
                <tbody>{codes.map((c) => (
                  <tr key={c.code} className="border-t border-line">
                    <td className="p-2 font-mono font-semibold">{c.code}</td>
                    <td className="p-2 capitalize">{c.plan || "pro"}</td>
                    <td className="p-2">{c.months} mois</td>
                    <td className="p-2">{c.used_by ? <span className="text-muted">utilisé</span> : <span className="font-semibold text-green-700">libre</span>}</td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
          )}
          {codes && codes.length === 0 && <p className="mt-2 text-sm text-muted">Aucun code pour l&apos;instant. Générez-en ci-dessus.</p>}
        </div>
      )}

      {promos && (
        <div className="rounded-xl border border-line p-4">
          <p className="mb-2 text-sm font-semibold">📣 Barre promo du haut (pub produits)</p>
          <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 p-3">
            <p className="text-sm font-semibold text-amber-800">🔑 Mots de passe oubliés</p>
            <p className="mt-0.5 text-xs text-amber-800/80">Génère un code pour un client (ou vois ci-dessous ceux qui ont cliqué « Mot de passe oublié »). Donne-le-lui ; il le saisit dans « Mot de passe oublié » avec son nouveau mot de passe. Valable 30 min.</p>
            <div className="mt-2 flex flex-wrap gap-2">
              <input className="field min-w-0 flex-1" type="email" value={resetEmail} onChange={(e) => setResetEmail(e.target.value)} placeholder="E-mail du client" />
              <button className="btn" disabled={!resetEmail.trim()} onClick={genResetCode}>Générer un code</button>
            </div>
            {resets.length > 0 && (
              <div className="mt-2 space-y-1">
                {resets.map((r) => (
                  <div key={r.login} className="flex flex-wrap items-center justify-between gap-2 rounded border border-amber-200 bg-white px-2 py-1 text-sm">
                    <span className="min-w-0 truncate">{r.login}</span>
                    <span className="font-mono text-base font-bold tracking-widest">{r.reset_code}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            <input className="field" value={np.text} onChange={(e) => setNp({ ...np, text: e.target.value })} placeholder="Nom du produit (ex. Orange Nola Fun)" />
            <input className="field" value={np.link} onChange={(e) => setNp({ ...np, link: e.target.value })} placeholder="Lien du bouton (site, WhatsApp…) — facultatif" />
            <input className="field" value={np.price} onChange={(e) => setNp({ ...np, price: e.target.value })} placeholder="Prix (ex. 400 000 GNF)" />
            <input className="field" value={np.old_price} onChange={(e) => setNp({ ...np, old_price: e.target.value })} placeholder="Ancien prix barré (ex. 800 000 GNF) — facultatif" />
            <input className="field" value={np.cta} onChange={(e) => setNp({ ...np, cta: e.target.value })} placeholder="Bouton (défaut : Souscrire)" />
            <button className="btn" onClick={addPromo}>Ajouter</button>
          </div>
          <p className="mt-1 text-xs text-muted">Comment ça marche : tu ajoutes un produit ici → il s&apos;affiche en haut du site pour tous les visiteurs (pas les abonnés Pro). Plusieurs produits défilent toutes les 5 s. « Désactiver » le cache sans le supprimer.</p>
          {promos.length > 0 && (
            <div className="mt-3 space-y-2">
              {promos.map((pr) => (
                <div key={pr.id} className="flex flex-wrap items-center gap-2 rounded-lg border border-line p-2 text-sm">
                  <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${pr.active ? "bg-green-100 text-green-700" : "bg-stone-100 text-stone-500"}`}>{pr.active ? "actif" : "inactif"}</span>
                  <span className="min-w-0 flex-1 truncate">{pr.text}{pr.price && <span className="font-semibold"> · {pr.price}</span>}{pr.old_price && <span className="text-muted line-through"> {pr.old_price}</span>}{pr.link && <span className="text-muted"> · {pr.link}</span>}</span>
                  <button onClick={() => togglePromo(pr.id)} className="rounded border border-line px-2 py-1 text-xs hover:bg-paper">{pr.active ? "Désactiver" : "Activer"}</button>
                  <button onClick={() => delPromo(pr.id)} className="rounded border border-line px-2 py-1 text-xs text-red-600 hover:bg-red-50">Supprimer</button>
                </div>
              ))}
            </div>
          )}
          <p className="mt-2 text-xs text-muted">Les messages actifs défilent en haut du site (cachés pour les abonnés Pro).</p>
        </div>
      )}

      {users && (
        <div className="rounded-xl border border-line p-4">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-semibold">👥 Inscrits <span className="text-muted">({users.length})</span></p>
            <label className="flex items-center gap-2 text-sm text-muted">Durée à l&apos;activation
              <select className="field w-auto py-1" value={am} onChange={(e) => setAm(Number(e.target.value))}>{[1, 3, 6, 12].map((m) => <option key={m} value={m}>{m} mois</option>)}</select>
            </label>
          </div>
          {users.length === 0 ? <p className="text-sm text-muted">Aucun inscrit pour l&apos;instant.</p> : (
            <div className="max-h-80 overflow-auto rounded-lg border border-line">
              <table className="w-full text-sm">
                <thead className="sticky top-0 bg-paper text-left text-muted"><tr><th className="p-2">Compte</th><th className="p-2">Offre</th><th className="p-2">État</th><th className="p-2">Validé</th><th className="p-2">Actions</th></tr></thead>
                <tbody>{users.map((u) => (
                  <tr key={u.id} className="border-t border-line align-top">
                    <td className="p-2"><div className="font-semibold">{u.login}</div>{u.name && <div className="text-xs text-muted">{u.name}</div>}<div className="text-xs text-muted">{new Date(u.created_at).toLocaleDateString("fr-FR")}</div></td>
                    <td className="p-2"><span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${u.plan === "gratuit" ? "bg-stone-100 text-stone-600" : "bg-brand-soft text-brand-dark"}`}>{u.plan}</span>{u.pro_until && new Date(u.pro_until) > new Date() && <div className="mt-1 text-xs text-muted">jusqu&apos;au {new Date(u.pro_until).toLocaleDateString("fr-FR")}</div>}</td>
                    <td className="p-2">{(() => { const s = u.state || "actif"; const map: Record<string, string> = { actif: "bg-green-100 text-green-700", resilie: "bg-amber-100 text-amber-700", suspendu: "bg-red-100 text-red-700" }; const lab: Record<string, string> = { actif: "Actif", resilie: "Résilié", suspendu: "Suspendu" }; return <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${map[s] || "bg-stone-100 text-stone-600"}`}>{lab[s] || s}</span>; })()}</td>
                    <td className="p-2">{u.validated ? <span className="font-semibold text-green-700">✓ oui</span> : <span className="text-amber-700">en attente</span>}</td>
                    <td className="p-2">
                      <div className="flex flex-wrap gap-1">
                        {!u.validated && <button onClick={() => validateUser(u.id)} className="rounded border border-line px-2 py-1 text-xs hover:bg-paper">Valider</button>}
                        <button onClick={() => activateUser(u.id, "pro", am)} className="rounded bg-brand px-2 py-1 text-xs font-semibold text-white hover:brightness-110">Activer Pro</button>
                        <button onClick={() => activateUser(u.id, "entreprise", am)} className="rounded bg-ink px-2 py-1 text-xs font-semibold text-white hover:brightness-110">Entreprise</button>
                        {u.plan !== "gratuit" && <button onClick={() => activateUser(u.id, "gratuit", 0)} className="rounded border border-line px-2 py-1 text-xs text-muted hover:bg-paper">Repasser gratuit</button>}
                        {(u.state || "actif") === "suspendu"
                          ? <button onClick={() => setUserState(u.id, "actif")} className="rounded border border-green-300 px-2 py-1 text-xs font-semibold text-green-700 hover:bg-green-50">Réactiver</button>
                          : <button onClick={() => setUserState(u.id, "suspendu")} className="rounded border border-amber-300 px-2 py-1 text-xs font-semibold text-amber-700 hover:bg-amber-50">Suspendre</button>}
                        <button onClick={() => rejectUser(u.id, u.name || u.login)} className="rounded border border-red-200 px-2 py-1 text-xs font-semibold text-red-600 hover:bg-red-50">Rejeter</button>
                      </div>
                    </td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
          )}
          <p className="mt-2 text-xs text-muted">Un compte est validé automatiquement si l&apos;inscrit clique sur son lien de validation, ou manuellement avec « Valider ». « Activer Pro/Entreprise » accorde l&apos;offre pour la durée choisie (après paiement Mobile Money).</p>
        </div>
      )}

      {msgs && (
        <div className="mt-2">
          <p className="mb-2 text-sm font-semibold">💡 Messages — Boîte à idées <span className="text-muted">({msgs.length})</span></p>
          {msgs.length === 0 ? <p className="text-sm text-muted">Aucun message pour l&apos;instant.</p> : (
            <div className="space-y-2">
              {msgs.map((m) => (
                <div key={m.id} className="rounded-xl border border-line p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                    <div className="flex items-center gap-2">
                      <span className="rounded-full bg-brand-soft px-2 py-0.5 text-xs font-semibold text-brand-dark">{m.type || "Message"}</span>
                      <span className="font-semibold">{m.name || "Anonyme"}</span>
                      {m.email && <a href={`mailto:${m.email}`} className="text-brand underline">{m.email}</a>}
                    </div>
                    <span className="text-xs text-muted">{new Date(m.created_at).toLocaleString("fr-FR")}</span>
                  </div>
                  <p className="mt-1.5 whitespace-pre-wrap text-sm text-ink/90">{m.message}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
