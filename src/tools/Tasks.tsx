"use client";
import { useEffect, useMemo, useState } from "react";
import { load, save } from "@/lib/storage";
import { download } from "@/lib/format";

type Status = "todo" | "doing" | "done";
type Prio = "basse" | "normale" | "haute";
interface Check { id: string; text: string; done: boolean }
interface Task {
  id: string; title: string; project: string; status: Status; prio: Prio; who: string;
  start: string; due: string; progress: number; checks: Check[]; notes: string; created: string;
}
interface Project { id: string; name: string; color: string }
interface Store { projects: Project[]; tasks: Task[] }

const STATUS: { id: Status; name: string; color: string; tint: string }[] = [
  { id: "todo", name: "À faire", color: "#f59e0b", tint: "#fff7ed" },
  { id: "doing", name: "En cours", color: "#3b82f6", tint: "#eff6ff" },
  { id: "done", name: "Terminé", color: "#16a34a", tint: "#f0fdf4" },
];
const ini = (n: string) => { const p = (n || "").trim().split(/\s+/).filter(Boolean); return ((p[0]?.[0] || "") + (p[1]?.[0] || "")).toUpperCase() || "?"; };
const PRIO: Record<Prio, { name: string; cls: string }> = {
  haute: { name: "Haute", cls: "bg-red-100 text-red-700" },
  normale: { name: "Normale", cls: "bg-stone-100 text-stone-700" },
  basse: { name: "Basse", cls: "bg-sky-100 text-sky-700" },
};
const COLORS = ["#0a4aa3", "#1e40af", "#b45309", "#7c3aed", "#be123c", "#15803d"];
const uid = () => Math.random().toString(36).slice(2, 10);
const iso = (d: Date) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
const TODAY = () => iso(new Date());
const addDays = (n: number) => iso(new Date(Date.now() + n * 864e5));
const fr = (s: string) => (s ? new Date(s + "T12:00").toLocaleDateString("fr-FR", { day: "numeric", month: "short" }) : "");

// Avancement : la liste de contrôle décide si elle existe, sinon le curseur ; « Terminé » = 100 %
const pct = (t: Task) => (t.status === "done" ? 100 : t.checks.length ? Math.round((t.checks.filter((c) => c.done).length / t.checks.length) * 100) : t.progress);
const late = (t: Task) => !!t.due && t.status !== "done" && t.due < TODAY();

function seed(): Store {
  const p = { id: uid(), name: "Mon premier projet", color: COLORS[0] };
  const mk = (title: string, status: Status, prio: Prio, due: number, progress: number, who = ""): Task =>
    ({ id: uid(), title, project: p.id, status, prio, who, start: addDays(-2), due: addDays(due), progress, checks: [], notes: "", created: TODAY() });
  return { projects: [p], tasks: [
    mk("Exemple : préparer le devis client", "doing", "haute", 1, 40, "Moi"),
    mk("Exemple : commander le stock", "todo", "normale", 4, 0),
    mk("Exemple : publier l'annonce", "done", "basse", -1, 100),
  ] };
}

// « Appeler le fournisseur @Moussa !haute demain » → tâche
function quickParse(raw: string) {
  let s = raw, who = "", prio: Prio = "normale", due = "";
  s = s.replace(/@(\S+)/, (_, w) => ((who = w), ""));
  s = s.replace(/!(haute|urgent|basse|normale)\b/i, (_, p) => ((prio = (p.toLowerCase() === "urgent" ? "haute" : p.toLowerCase()) as Prio), ""));
  s = s.replace(/\b(aujourd'hui|demain|après-demain)\b/i, (m) => ((due = addDays({ "aujourd'hui": 0, demain: 1, "après-demain": 2 }[m.toLowerCase() as "demain"] ?? 0)), ""));
  s = s.replace(/\b(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\b/, (_, d, m, y) => {
    const yy = y ? (y.length === 2 ? 2000 + +y : +y) : new Date().getFullYear();
    due = `${yy}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    return "";
  });
  return { title: s.replace(/\s+/g, " ").trim(), who, prio, due };
}

function Donut({ parts, label }: { parts: { v: number; c: string; name: string }[]; label: string }) {
  const total = parts.reduce((a, p) => a + p.v, 0) || 1;
  let acc = 0;
  const R = 52, C = 2 * Math.PI * R;
  return (
    <div className="flex items-center gap-5">
      <svg viewBox="0 0 140 140" className="h-36 w-36 shrink-0">
        <circle cx="70" cy="70" r={R} fill="none" stroke="#f5f5f4" strokeWidth="18" />
        {parts.map((p, i) => {
          const len = (p.v / total) * C, el = <circle key={i} cx="70" cy="70" r={R} fill="none" stroke={p.c} strokeWidth="18" strokeDasharray={`${len} ${C - len}`} strokeDashoffset={-acc} transform="rotate(-90 70 70)" />;
          acc += len;
          return el;
        })}
        <text x="70" y="68" textAnchor="middle" fontSize="24" fontWeight="700" fill="#1c1917">{label}</text>
        <text x="70" y="88" textAnchor="middle" fontSize="11" fill="#57534e">avancement</text>
      </svg>
      <ul className="space-y-1.5 text-sm">
        {parts.map((p) => <li key={p.name} className="flex items-center gap-2"><span className="h-3 w-3 rounded-sm" style={{ background: p.c }} />{p.name} <b className="ml-auto pl-4">{p.v}</b></li>)}
      </ul>
    </div>
  );
}

const Bar = ({ value, color = "#0a4aa3" }: { value: number; color?: string }) => (
  <div className="h-2 w-full overflow-hidden rounded-full bg-stone-100"><div className="h-full rounded-full transition-all" style={{ width: `${value}%`, background: color }} /></div>
);

export default function Tasks() {
  const [st, setSt] = useState<Store>({ projects: [], tasks: [] });
  const [ready, setReady] = useState(false);
  const [view, setView] = useState<"tableau" | "liste" | "planning" | "bilan">("tableau");
  const [projectFilter, setProjectFilter] = useState("all");
  const [whoFilter, setWhoFilter] = useState("");
  const [quick, setQuick] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const [drag, setDrag] = useState<string | null>(null);
  const [bell, setBell] = useState(false);
  const [perm, setPerm] = useState<string>("default");

  useEffect(() => {
    const s = load<Store | null>("taches", null);
    setSt(s && s.projects?.length ? s : seed());
    setReady(true);
    if ("Notification" in window) setPerm(Notification.permission);
  }, []);
  useEffect(() => { if (ready) save("taches", st); }, [st, ready]);

  // Rappels navigateur : une fois par jour et par tâche, pour les échéances d'aujourd'hui / demain / en retard
  useEffect(() => {
    if (!ready) return;
    const check = () => {
      if (!("Notification" in window) || Notification.permission !== "granted") return;
      const sent = load<Record<string, string>>("taches-rappels", {});
      const today = TODAY();
      st.tasks.filter((t) => t.status !== "done" && t.due && t.due <= addDays(1)).forEach((t) => {
        if (sent[t.id] === today) return;
        const when = t.due < today ? "est en retard" : t.due === today ? "est à rendre aujourd'hui" : "est à rendre demain";
        try { new Notification("NaamouApps — rappel", { body: `« ${t.title} » ${when}.`, icon: "/icon-192.png", tag: t.id }); } catch { /* */ }
        sent[t.id] = today;
      });
      save("taches-rappels", sent);
    };
    check();
    const i = setInterval(check, 60_000);
    return () => clearInterval(i);
  }, [st.tasks, ready]);

  const set = (fn: (s: Store) => Store) => setSt((s) => fn(structuredClone(s)));
  const upTask = (id: string, patch: Partial<Task>) => set((s) => ({ ...s, tasks: s.tasks.map((t) => (t.id === id ? { ...t, ...patch } : t)) }));
  const delTask = (id: string) => { set((s) => ({ ...s, tasks: s.tasks.filter((t) => t.id !== id) })); setOpen(null); };
  const curProject = projectFilter === "all" ? st.projects[0]?.id : projectFilter;

  const addQuick = () => {
    const q = quickParse(quick);
    if (!q.title) return;
    set((s) => ({ ...s, tasks: [{ id: uid(), title: q.title, project: curProject, status: "todo", prio: q.prio, who: q.who, start: TODAY(), due: q.due, progress: 0, checks: [], notes: "", created: TODAY() }, ...s.tasks] }));
    setQuick("");
  };
  const addProject = () => {
    const name = prompt("Nom du nouveau projet :");
    if (!name) return;
    const p = { id: uid(), name, color: COLORS[st.projects.length % COLORS.length] };
    set((s) => ({ ...s, projects: [...s.projects, p] }));
    setProjectFilter(p.id);
  };

  const visible = useMemo(() => st.tasks.filter((t) => (projectFilter === "all" || t.project === projectFilter) && (!whoFilter || t.who === whoFilter)), [st.tasks, projectFilter, whoFilter]);
  const people = [...new Set(st.tasks.map((t) => t.who).filter(Boolean))];
  const proj = (id: string) => st.projects.find((p) => p.id === id);
  const globalPct = visible.length ? Math.round(visible.reduce((a, t) => a + pct(t), 0) / visible.length) : 0;
  const alerts = st.tasks.filter((t) => t.status !== "done" && t.due && t.due <= addDays(1)).sort((a, b) => a.due.localeCompare(b.due));
  const sel = st.tasks.find((t) => t.id === open);

  const askPerm = async () => { if ("Notification" in window) setPerm(await Notification.requestPermission()); };
  const exportJson = () => download(new Blob([JSON.stringify(st, null, 2)], { type: "application/json" }), `taches-${TODAY()}.json`);
  const importJson = (f?: File) => { if (!f) return; f.text().then((t) => { try { const s = JSON.parse(t); if (s.projects && s.tasks) setSt(s); } catch { alert("Fichier invalide."); } }); };

  const Card = ({ t }: { t: Task }) => {
    const pc = proj(t.project)?.color || "#0a4aa3";
    return (
      <div draggable onDragStart={() => setDrag(t.id)} onClick={() => setOpen(t.id)}
        className={`group cursor-pointer overflow-hidden rounded-lg border bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md ${late(t) ? "border-red-300" : "border-line"}`}>
        <div className="h-1" style={{ background: pc }} />
        <div className="p-3">
          <div className="mb-1.5 flex items-center gap-2">
            <span className="truncate rounded px-1.5 py-0.5 text-[11px] font-semibold" style={{ background: pc + "1f", color: pc }}>{proj(t.project)?.name || "Projet"}</span>
            {t.who && <span className="ml-auto grid h-6 w-6 shrink-0 place-items-center rounded-full text-[10px] font-bold text-white" style={{ background: pc }} title={`@${t.who}`}>{ini(t.who)}</span>}
          </div>
          <p className={`text-sm font-semibold leading-snug ${t.status === "done" ? "text-muted line-through" : "text-ink"}`}>{t.title}</p>
          <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs">
            <span className={`rounded-full px-2 py-0.5 font-medium ${PRIO[t.prio].cls}`}>{PRIO[t.prio].name}</span>
            {t.due && <span className={`rounded-full px-2 py-0.5 font-medium ${late(t) ? "bg-red-600 text-white" : "bg-stone-100 text-stone-600"}`}>📅 {fr(t.due)}</span>}
            {t.checks.length > 0 && <span className="rounded-full bg-stone-100 px-2 py-0.5 text-stone-600">☑ {t.checks.filter((c) => c.done).length}/{t.checks.length}</span>}
          </div>
          <div className="mt-2.5 flex items-center gap-2"><Bar value={pct(t)} color={pc} /><span className="w-9 text-right text-xs font-semibold text-muted">{pct(t)}%</span></div>
        </div>
      </div>
    );
  };

  // Planning (diagramme de Gantt simplifié)
  const plan = visible.filter((t) => t.due).sort((a, b) => (a.start || a.due).localeCompare(b.start || b.due));
  const pStart = plan.length ? plan.reduce((m, t) => ((t.start || t.due) < m ? t.start || t.due : m), plan[0].start || plan[0].due) : TODAY();
  const pEnd = plan.length ? plan.reduce((m, t) => (t.due > m ? t.due : m), plan[0].due) : addDays(7);
  const t0 = Date.parse(pStart < TODAY() ? pStart : TODAY()), t1 = Math.max(Date.parse(pEnd), t0 + 6 * 864e5) + 864e5;
  const X = (d: string) => ((Date.parse(d) - t0) / (t1 - t0)) * 100;
  const days = Math.round((t1 - t0) / 864e5);

  return (
    <div className="space-y-5">
      {/* Barre du haut */}
      <div className="flex flex-wrap items-center gap-2">
        <select className="field w-auto" value={projectFilter} onChange={(e) => setProjectFilter(e.target.value)} aria-label="Projet">
          <option value="all">Tous les projets</option>
          {st.projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        <button className="btn-ghost text-sm" onClick={addProject}>+ Projet</button>
        {people.length > 0 && (
          <select className="field w-auto" value={whoFilter} onChange={(e) => setWhoFilter(e.target.value)} aria-label="Personne">
            <option value="">Toute l&apos;équipe</option>{people.map((p) => <option key={p} value={p}>@{p}</option>)}
          </select>
        )}
        <div className="ml-auto flex items-center gap-2">
          <div className="relative">
            <button className="btn-ghost relative text-sm" onClick={() => setBell(!bell)} aria-label="Rappels">
              🔔 {alerts.length > 0 && <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-red-600 px-1 text-xs font-bold text-white">{alerts.length}</span>}
            </button>
            {bell && (
              <div className="absolute right-0 z-30 mt-2 w-80 rounded-xl border border-line bg-white p-3 shadow-lg">
                <p className="mb-2 font-semibold">Rappels</p>
                {alerts.length ? alerts.map((t) => (
                  <button key={t.id} onClick={() => { setOpen(t.id); setBell(false); }} className="block w-full rounded-lg px-2 py-1.5 text-left text-sm hover:bg-paper">
                    <span className={late(t) ? "font-semibold text-red-600" : t.due === TODAY() ? "font-semibold text-amber-600" : "text-muted"}>
                      {late(t) ? "En retard" : t.due === TODAY() ? "Aujourd'hui" : "Demain"}
                    </span> · {t.title}
                  </button>
                )) : <p className="text-sm text-muted">Rien d&apos;urgent. 👍</p>}
                {perm !== "granted" ? (
                  <button className="btn mt-3 w-full text-sm" onClick={askPerm} disabled={perm === "denied"}>{perm === "denied" ? "Notifications bloquées dans le navigateur" : "Activer les notifications"}</button>
                ) : <p className="mt-3 text-xs text-muted">✓ Notifications activées : un rappel par jour pour les tâches d&apos;aujourd&apos;hui, de demain et en retard, tant que la page est ouverte ou installée.</p>}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Ajout rapide */}
      <div className="flex gap-2">
        <input className="field flex-1" value={quick} onChange={(e) => setQuick(e.target.value)} onKeyDown={(e) => e.key === "Enter" && addQuick()}
          placeholder="Ajouter une tâche… ex. : Appeler le fournisseur @Moussa !haute demain" aria-label="Nouvelle tâche" />
        <button className="btn" onClick={addQuick}>Ajouter</button>
      </div>
      <p className="-mt-3 text-xs text-muted">Astuce : <b>@nom</b> pour attribuer, <b>!haute</b> ou <b>!basse</b> pour la priorité, <b>demain</b> ou <b>15/12</b> pour l&apos;échéance.</p>

      {/* Indicateurs */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {[
          ["Avancement global", `${globalPct} %`, <Bar key="b" value={globalPct} />],
          ["Tâches", String(visible.length), <span key="s" className="text-xs text-muted">{visible.filter((t) => t.status === "done").length} terminée(s)</span>],
          ["En retard", String(visible.filter(late).length), <span key="l" className="text-xs text-muted">à traiter en priorité</span>],
          ["Cette semaine", String(visible.filter((t) => t.status !== "done" && t.due && t.due <= addDays(7)).length), <span key="w" className="text-xs text-muted">échéances sous 7 jours</span>],
        ].map(([l, v, extra], i) => (
          <div key={i} className={`rounded-xl border p-4 ${i === 2 && Number(v) > 0 ? "border-red-200 bg-red-50" : "border-line bg-white"}`}>
            <p className="text-xs font-medium uppercase tracking-wide text-muted">{l}</p>
            <p className="my-1 text-2xl font-bold">{v}</p>{extra}
          </div>
        ))}
      </div>

      {/* Onglets de vue */}
      <div className="flex gap-1 rounded-lg bg-paper p-1 sm:w-fit">
        {([["tableau", "Tableau"], ["liste", "Liste"], ["planning", "Planning"], ["bilan", "Bilan"]] as const).map(([k, n]) => (
          <button key={k} onClick={() => setView(k)} className={`flex-1 whitespace-nowrap rounded-md px-3 py-2 text-sm font-semibold sm:px-4 ${view === k ? "bg-white text-brand shadow-sm" : "text-muted"}`}>{n}</button>
        ))}
      </div>

      {view === "tableau" && (
        <div className="grid items-start gap-4 md:grid-cols-3">
          {STATUS.map((s) => {
            const list = visible.filter((t) => t.status === s.id);
            return (
              <div key={s.id} onDragOver={(e) => e.preventDefault()} onDrop={() => { if (drag) upTask(drag, { status: s.id, ...(s.id === "done" ? { progress: 100 } : {}) }); setDrag(null); }}
                className={`flex flex-col overflow-hidden rounded-xl border shadow-sm transition ${drag ? "border-dashed border-brand/60" : "border-line"}`}>
                <div className="flex items-center gap-2 px-3 py-2.5 text-white" style={{ background: s.color }}>
                  <span className="h-2.5 w-2.5 rounded-full bg-white/90" />
                  <b className="text-sm font-bold">{s.name}</b>
                  <span className="ml-auto grid h-6 min-w-6 place-items-center rounded-full bg-white/25 px-1.5 text-sm font-bold">{list.length}</span>
                </div>
                <div className="min-h-32 flex-1 space-y-2.5 p-3" style={{ background: s.tint }}>
                  {list.map((t) => <Card key={t.id} t={t} />)}
                  {list.length === 0 && <p className="rounded-lg border border-dashed border-stone-300 py-6 text-center text-sm text-muted">Glissez une tâche ici</p>}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {view === "liste" && (
        <div className="overflow-x-auto rounded-xl border border-line bg-white">
          <table className="w-full min-w-[720px] text-sm">
            <thead className="bg-paper text-left text-muted"><tr><th className="p-3">Tâche</th><th className="p-3">Projet</th><th className="p-3">Statut</th><th className="p-3">Priorité</th><th className="p-3">Pour</th><th className="p-3">Échéance</th><th className="w-40 p-3">Avancement</th></tr></thead>
            <tbody>
              {[...visible].sort((a, b) => (a.status === "done" ? 1 : 0) - (b.status === "done" ? 1 : 0) || (a.due || "9").localeCompare(b.due || "9")).map((t) => (
                <tr key={t.id} className="cursor-pointer border-t border-line hover:bg-paper" onClick={() => setOpen(t.id)}>
                  <td className={`p-3 font-medium ${t.status === "done" ? "text-muted line-through" : ""}`}>{t.title}</td>
                  <td className="p-3"><span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full" style={{ background: proj(t.project)?.color }} />{proj(t.project)?.name}</span></td>
                  <td className="p-3">{STATUS.find((s) => s.id === t.status)?.name}</td>
                  <td className="p-3"><span className={`rounded px-1.5 py-0.5 text-xs ${PRIO[t.prio].cls}`}>{PRIO[t.prio].name}</span></td>
                  <td className="p-3">{t.who && `@${t.who}`}</td>
                  <td className={`p-3 ${late(t) ? "font-semibold text-red-600" : ""}`}>{fr(t.due)}</td>
                  <td className="p-3"><div className="flex items-center gap-2"><Bar value={pct(t)} /><span className="w-9 text-right text-xs">{pct(t)}%</span></div></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {view === "planning" && (
        <div className="overflow-x-auto rounded-xl border border-line bg-white p-4">
          {plan.length === 0 ? <p className="py-8 text-center text-muted">Ajoutez des échéances à vos tâches pour voir le planning.</p> : (
            <div className="min-w-[720px]">
              <div className="relative ml-48 h-6 text-xs text-muted">
                {Array.from({ length: days + 1 }, (_, i) => i).filter((i) => days <= 14 || i % Math.ceil(days / 14) === 0).map((i) => (
                  <span key={i} className="absolute -translate-x-1/2" style={{ left: `${(i / days) * 100}%` }}>{fr(iso(new Date(t0 + i * 864e5)))}</span>
                ))}
              </div>
              <div className="relative">
                <div className="pointer-events-none absolute bottom-0 top-0 ml-48 w-[calc(100%-12rem)]">
                  <div className="absolute bottom-0 top-0 border-l-2 border-dashed border-accent" style={{ left: `${X(TODAY())}%` }} title="Aujourd'hui" />
                </div>
                {plan.map((t) => {
                  const a = X(t.start && t.start <= t.due ? t.start : t.due), b = X(t.due) + 100 / days;
                  const c = late(t) ? "#dc2626" : proj(t.project)?.color || "#0a4aa3";
                  return (
                    <div key={t.id} className="flex h-10 items-center border-t border-line/60">
                      <button onClick={() => setOpen(t.id)} className="w-48 truncate pr-3 text-left text-sm hover:text-brand">{t.title}</button>
                      <div className="relative h-full flex-1">
                        <div className="absolute top-2 h-6 overflow-hidden rounded-md" style={{ left: `${a}%`, width: `${Math.max(b - a, 2)}%`, background: c + "33", border: `1.5px solid ${c}` }}>
                          <div className="h-full" style={{ width: `${pct(t)}%`, background: c }} />
                        </div>
                        <span className="absolute top-2.5 text-xs font-semibold" style={{ left: `calc(${Math.min(b, 92)}% + 6px)` }}>{pct(t)}%</span>
                      </div>
                    </div>
                  );
                })}
              </div>
              <p className="mt-3 text-xs text-muted">La partie pleine de chaque barre = avancement. Trait orange = aujourd&apos;hui. En rouge = en retard.</p>
            </div>
          )}
        </div>
      )}

      {view === "bilan" && (
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="rounded-xl border border-line bg-white p-5">
            <h3 className="mb-4 font-semibold">Répartition par statut</h3>
            <Donut label={`${globalPct}%`} parts={STATUS.map((s) => ({ v: visible.filter((t) => t.status === s.id).length, c: s.color, name: s.name }))} />
          </div>
          <div className="rounded-xl border border-line bg-white p-5">
            <h3 className="mb-4 font-semibold">Avancement par projet</h3>
            <div className="space-y-3">
              {st.projects.map((p) => {
                const ts = st.tasks.filter((t) => t.project === p.id), v = ts.length ? Math.round(ts.reduce((a, t) => a + pct(t), 0) / ts.length) : 0;
                return <div key={p.id}><div className="mb-1 flex justify-between text-sm"><span>{p.name} <span className="text-muted">({ts.length})</span></span><b>{v} %</b></div><Bar value={v} color={p.color} /></div>;
              })}
            </div>
          </div>
          <div className="rounded-xl border border-line bg-white p-5 lg:col-span-2">
            <h3 className="mb-4 font-semibold">Charge par personne</h3>
            {people.length === 0 ? <p className="text-sm text-muted">Attribuez des tâches avec @nom pour voir la charge de chacun.</p> : (
              <div className="space-y-3">
                {people.map((w) => {
                  const ts = st.tasks.filter((t) => t.who === w), max = Math.max(...people.map((p) => st.tasks.filter((t) => t.who === p).length));
                  return (
                    <div key={w} className="flex items-center gap-3 text-sm">
                      <span className="w-28 truncate">@{w}</span>
                      <div className="flex h-6 flex-1 overflow-hidden rounded-md bg-stone-100" style={{ maxWidth: `${(ts.length / max) * 100}%` }}>
                        {STATUS.map((s) => { const n = ts.filter((t) => t.status === s.id).length; return n ? <div key={s.id} style={{ width: `${(n / ts.length) * 100}%`, background: s.color }} title={`${s.name} : ${n}`} /> : null; })}
                      </div>
                      <span className="w-24 text-right text-muted">{ts.filter((t) => t.status === "done").length}/{ts.length} finies</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      <div className="flex flex-wrap gap-3 border-t border-line pt-4 text-sm">
        <button className="btn-ghost text-sm" onClick={exportJson}>Sauvegarder (fichier)</button>
        <label className="btn-ghost cursor-pointer text-sm">Restaurer<input type="file" accept="application/json" className="hidden" onChange={(e) => importJson(e.target.files?.[0])} /></label>
        <p className="self-center text-xs text-muted">Vos tâches sont enregistrées dans cet appareil. Le travail en équipe synchronisé arrive avec l&apos;Espace Pro.</p>
      </div>

      {/* Fiche tâche */}
      {sel && (
        <div className="fixed inset-0 z-40 flex justify-end bg-black/30" onClick={() => setOpen(null)}>
          <div className="h-full w-full max-w-md overflow-y-auto bg-white p-6 shadow-xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start gap-2">
              <textarea className="flex-1 resize-none text-xl font-bold outline-none" rows={2} value={sel.title} onChange={(e) => upTask(sel.id, { title: e.target.value })} />
              <button onClick={() => setOpen(null)} className="text-2xl text-muted" aria-label="Fermer">×</button>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <label><span className="label">Statut</span><select className="field" value={sel.status} onChange={(e) => upTask(sel.id, { status: e.target.value as Status, ...(e.target.value === "done" ? { progress: 100 } : {}) })}>{STATUS.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
              <label><span className="label">Priorité</span><select className="field" value={sel.prio} onChange={(e) => upTask(sel.id, { prio: e.target.value as Prio })}>{(Object.keys(PRIO) as Prio[]).map((p) => <option key={p} value={p}>{PRIO[p].name}</option>)}</select></label>
              <label><span className="label">Projet</span><select className="field" value={sel.project} onChange={(e) => upTask(sel.id, { project: e.target.value })}>{st.projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
              <label><span className="label">Responsable</span><input className="field" value={sel.who} onChange={(e) => upTask(sel.id, { who: e.target.value.replace(/^@/, "") })} placeholder="Nom" /></label>
              <label><span className="label">Début</span><input className="field" type="date" value={sel.start} onChange={(e) => upTask(sel.id, { start: e.target.value })} /></label>
              <label><span className="label">Échéance</span><input className="field" type="date" value={sel.due} onChange={(e) => upTask(sel.id, { due: e.target.value })} /></label>
            </div>
            <div className="mt-5">
              <div className="mb-1 flex justify-between"><span className="label mb-0">Avancement</span><b>{pct(sel)} %</b></div>
              {sel.checks.length ? <Bar value={pct(sel)} /> : (
                <input type="range" min={0} max={100} step={5} value={pct(sel)} className="w-full accent-[#0a4aa3]"
                  onChange={(e) => { const v = +e.target.value; upTask(sel.id, { progress: v, status: v === 100 ? "done" : v > 0 ? "doing" : sel.status === "done" ? "doing" : sel.status }); }} />
              )}
              <p className="mt-1 text-xs text-muted">{sel.checks.length ? "Calculé à partir de la liste de contrôle." : "Déplacez le curseur, ou ajoutez des étapes ci-dessous pour un calcul automatique."}</p>
            </div>
            <div className="mt-5">
              <p className="label">Étapes (liste de contrôle)</p>
              <div className="space-y-1.5">
                {sel.checks.map((c) => (
                  <div key={c.id} className="flex items-center gap-2">
                    <input type="checkbox" checked={c.done} onChange={(e) => { const checks = sel.checks.map((x) => (x.id === c.id ? { ...x, done: e.target.checked } : x)); const all = checks.every((x) => x.done); upTask(sel.id, { checks, status: all ? "done" : checks.some((x) => x.done) ? "doing" : sel.status === "done" ? "doing" : sel.status }); }} />
                    <input className="flex-1 rounded px-1 py-0.5 text-sm outline-none focus:bg-paper" value={c.text} onChange={(e) => upTask(sel.id, { checks: sel.checks.map((x) => (x.id === c.id ? { ...x, text: e.target.value } : x)) })} />
                    <button className="text-muted hover:text-red-600" onClick={() => upTask(sel.id, { checks: sel.checks.filter((x) => x.id !== c.id) })} aria-label="Supprimer l'étape">×</button>
                  </div>
                ))}
              </div>
              <input className="field mt-2 text-sm" placeholder="+ Ajouter une étape (Entrée)" onKeyDown={(e) => {
                const v = (e.target as HTMLInputElement).value.trim();
                if (e.key === "Enter" && v) { upTask(sel.id, { checks: [...sel.checks, { id: uid(), text: v, done: false }], status: sel.status === "done" ? "doing" : sel.status }); (e.target as HTMLInputElement).value = ""; }
              }} />
            </div>
            <label className="mt-5 block"><span className="label">Notes</span><textarea className="field min-h-24 text-sm" value={sel.notes} onChange={(e) => upTask(sel.id, { notes: e.target.value })} /></label>
            <button className="mt-6 text-sm text-red-600 hover:underline" onClick={() => confirm("Supprimer cette tâche ?") && delTask(sel.id)}>Supprimer la tâche</button>
          </div>
        </div>
      )}
    </div>
  );
}
