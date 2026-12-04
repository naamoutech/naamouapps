"use client";
import { useEffect, useState } from "react";
import { API_BASE } from "@/lib/api";
import { tools } from "@/lib/tools";

interface Stats { days: number; visitors: number; pageViews: number; byDay: { day: string; views: number; visitors: number }[]; topTools: { path: string; views: number }[]; topPages: { path: string; views: number }[]; devices: { device: string; cnt: number }[] }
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
  const [state, setState] = useState<"idle" | "loading" | "error">("idle");
  const [err, setErr] = useState("");

  useEffect(() => { try { const c = JSON.parse(localStorage.getItem("naamouapps:admincfg") || "{}"); if (c.base) setBase(c.base); if (c.key) setKey(c.key); } catch { /* */ } }, []);

  const load = async () => {
    if (!base || !key) { setState("error"); setErr("Renseignez l'adresse de l'API et la clé admin."); return; }
    setState("loading"); setErr("");
    try {
      localStorage.setItem("naamouapps:admincfg", JSON.stringify({ base, key }));
      const r = await fetch(base.replace(/\/$/, "") + "/admin/analytics?days=" + days, { headers: { "x-admin-key": key } });
      if (!r.ok) throw new Error(r.status === 403 ? "Clé admin incorrecte." : "Serveur injoignable (code " + r.status + ").");
      setData(await r.json()); setState("idle");
    } catch (e) { setState("error"); setErr(e instanceof Error ? e.message : "Erreur. Vérifiez que le serveur (VPS) est en ligne."); }
  };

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
          <button className="btn" onClick={load}>Afficher</button>
        </div>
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
    </div>
  );
}
