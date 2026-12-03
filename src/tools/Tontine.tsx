"use client";
import { useEffect, useMemo, useState } from "react";
import { load, save } from "@/lib/storage";
import { download, enLettres } from "@/lib/format";
import { MONEYS, moneyLabel, moneyWords } from "@/lib/africa";

interface Collector { name: string; phones: string; zone: string; currency: string; commissionDays: number; note: string }
interface Client { id: string; num: number; name: string; phone: string; mise: number; created: string }
interface Card { clientId: string; month: string; days: Record<number, string>; avances: { date: string; amount: number }[]; closed?: string }
interface Store { collector: Collector; clients: Client[]; cards: Card[] }

const MOIS = ["Janvier", "Février", "Mars", "Avril", "Mai", "Juin", "Juillet", "Août", "Septembre", "Octobre", "Novembre", "Décembre"];
const uid = () => Math.random().toString(36).slice(2, 10);
const todayIso = () => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
const curMonth = () => todayIso().slice(0, 7);
const monthLabel = (m: string) => `${MOIS[+m.slice(5, 7) - 1]} ${m.slice(0, 4)}`;
const daysIn = (m: string) => new Date(+m.slice(0, 4), +m.slice(5, 7), 0).getDate();
const fmt = (n: number) => new Intl.NumberFormat("fr-FR").format(Math.round(n));
const EMPTY: Store = { collector: { name: "", phones: "", zone: "", currency: "XOF", commissionDays: 1, note: "Qui perd sa carte, perd son argent" }, clients: [], cards: [] };

function totals(card: Card, client: Client, c: Collector) {
  const paidDays = Object.keys(card.days).length;
  const verse = paidDays * client.mise;
  const commission = Math.min(verse, c.commissionDays * client.mise);
  const avances = card.avances.reduce((a, x) => a + x.amount, 0);
  return { paidDays, verse, commission, avances, aRemettre: Math.max(0, verse - commission - avances) };
}

// Carte mensuelle au format de la carte papier (SVG → image)
function cardSvg(st: Store, client: Client, card: Card) {
  const c = { ...st.collector, currency: moneyLabel(st.collector.currency === "FCFA" ? "XOF" : st.collector.currency) }, t = totals(card, client, c), n = daysIn(card.month);
  const W = 900, H = 600, cw = 78, ch = 46, gx = 60, gy = 250;
  const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
  let cells = "";
  for (let d = 1; d <= 31; d++) {
    const r = Math.floor((d - 1) / 10), col = (d - 1) % 10;
    const x = d === 31 ? gx + 9 * cw : gx + col * cw, y = d === 31 ? gy + 3 * ch : gy + r * ch;
    const paid = !!card.days[d], off = d > n;
    cells += `<rect x="${x}" y="${y}" width="${cw}" height="${ch}" fill="${off ? "#cbd5e1" : paid ? "#0a4aa3" : "none"}" stroke="#0f172a" stroke-width="2"/>`;
    cells += `<text x="${x + cw / 2}" y="${y + 31}" font-size="24" font-weight="700" text-anchor="middle" fill="${paid ? "#fff" : "#0f172a"}">${d}</text>`;
    if (paid) cells += `<path d="M${x + 8} ${y + 8}L${x + cw - 8} ${y + ch - 8}" stroke="#fde68a" stroke-width="2.5" opacity=".8"/>`;
  }
  const line = (label: string, value: string, x: number, y: number, w: number) =>
    `<text x="${x}" y="${y}" font-size="21" font-weight="700" fill="#0f172a">${label}</text><text x="${x + 8 + label.length * 11}" y="${y - 2}" font-size="21" fill="#1e3a8a" font-family="'Comic Sans MS', 'Segoe Print', cursive">${esc(value)}</text><line x1="${x + label.length * 11}" y1="${y + 4}" x2="${w}" y2="${y + 4}" stroke="#0f172a" stroke-dasharray="2 4"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" font-family="Arial, Helvetica, sans-serif">
  <rect width="${W}" height="${H}" rx="18" fill="#bfe3f5"/><rect x="10" y="10" width="${W - 20}" height="${H - 20}" rx="14" fill="none" stroke="#0f172a" stroke-width="2"/>
  <text x="${W / 2}" y="62" font-size="44" font-weight="900" text-anchor="middle" fill="#0f172a">CARTE TONTINE</text>
  <text x="${W / 2}" y="96" font-size="22" font-weight="700" text-anchor="middle" fill="#0f172a">${esc(c.name ? `${c.name} — ` : "")}Tél : ${esc(c.phones || "………………")}</text>
  <text x="${W / 2 - 40}" y="132" font-size="24" font-weight="700" text-anchor="middle" fill="#0f172a">Carte Mensuelle N° </text><text x="${W / 2 + 95}" y="132" font-size="24" fill="#1e3a8a" font-family="'Comic Sans MS', cursive">${client.num}</text>
  ${line("Nom :", client.name, 40, 175, 540)}${line("Tél :", client.phone, 600, 175, 860)}
  ${line("Versement par jour :", `${fmt(client.mise)} ${c.currency}`, 40, 220, 520)}${line("Mois de :", monthLabel(card.month), 560, 220, 860)}
  ${cells}
  ${line("Montant total versé :", `${fmt(t.verse)} ${c.currency}`, 40, 470, 690)}
  ${line("Avance :", t.avances ? `${fmt(t.avances)} ${c.currency}` : "", 40, 510, 400)}${line("Reste :", `${fmt(t.aRemettre)} ${c.currency}`, 430, 510, 860)}
  <text x="40" y="552" font-size="17" fill="#0f172a">Commission collecteur : ${fmt(t.commission)} ${c.currency} (${c.commissionDays} jour${c.commissionDays > 1 ? "s" : ""})</text>
  <text x="${W / 2}" y="582" font-size="19" font-weight="700" text-anchor="middle" fill="#0f172a">NB : ${esc(c.note)}</text>
</svg>`;
}

const svgToPng = (svg: string, name: string) => {
  const img = new Image();
  img.onload = () => {
    const c = document.createElement("canvas"); c.width = 1800; c.height = 1200;
    c.getContext("2d")!.drawImage(img, 0, 0, 1800, 1200);
    c.toBlob((b) => b && download(b, name), "image/png");
  };
  img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
};

export default function Tontine() {
  const [st, setSt] = useState<Store>(EMPTY);
  const [ready, setReady] = useState(false);
  const [tab, setTab] = useState<"tournee" | "clients" | "bilan" | "reglages">("tournee");
  const [month, setMonth] = useState(curMonth());
  const [openId, setOpenId] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [form, setForm] = useState({ name: "", phone: "", mise: "" });

  useEffect(() => { const s = load<Store>("tontine", EMPTY); setSt({ ...EMPTY, ...s, collector: { ...EMPTY.collector, ...s.collector } }); setReady(true); }, []);
  useEffect(() => { if (ready) save("tontine", st); }, [st, ready]);
  useEffect(() => { if (ready && !st.collector.name) setTab("reglages"); }, [ready]); // eslint-disable-line react-hooks/exhaustive-deps

  const c0 = st.collector;
  const c = { ...c0, currency: moneyLabel(c0.currency === "FCFA" ? "XOF" : c0.currency) };
  const cardOf = (clientId: string, m = month): Card => st.cards.find((k) => k.clientId === clientId && k.month === m) || { clientId, month: m, days: {}, avances: [] };
  const putCard = (card: Card) => setSt((s) => ({ ...s, cards: [...s.cards.filter((k) => !(k.clientId === card.clientId && k.month === card.month)), card] }));
  const today = todayIso(), isCurrent = month === curMonth(), dayNum = +today.slice(8, 10);

  // Encaisser : coche le(s) prochain(s) jour(s) non payé(s)
  const collect = (cl: Client, nDays = 1) => {
    const card = cardOf(cl.id); if (card.closed) return;
    const days = { ...card.days }; let left = nDays;
    for (let d = 1; d <= daysIn(month) && left > 0; d++) if (!days[d]) { days[d] = today; left--; }
    putCard({ ...card, days });
  };
  const toggleDay = (cl: Client, d: number) => {
    const card = cardOf(cl.id); if (card.closed || d > daysIn(month)) return;
    const days = { ...card.days };
    if (days[d]) delete days[d]; else days[d] = today;
    putCard({ ...card, days });
  };
  const addClient = () => {
    const mise = Number(form.mise.replace(/\s/g, ""));
    if (!form.name.trim() || !mise) return;
    const num = (st.clients.reduce((m, x) => Math.max(m, x.num), 0) || 0) + 1;
    setSt((s) => ({ ...s, clients: [...s.clients, { id: uid(), num, name: form.name.trim(), phone: form.phone.trim(), mise, created: today }] }));
    setForm({ name: "", phone: "", mise: "" });
  };
  const paidToday = (cl: Client) => Object.values(cardOf(cl.id).days).includes(today);
  const share = (cl: Client) => {
    const card = cardOf(cl.id), t = totals(card, cl, c);
    const msg = `CARTE TONTINE N°${cl.num} — ${cl.name}\n${monthLabel(month)} · ${fmt(cl.mise)} ${c.currency}/jour\nJours payés : ${t.paidDays}\nTotal versé : ${fmt(t.verse)} ${c.currency}${t.avances ? `\nAvances : ${fmt(t.avances)} ${c.currency}` : ""}\nÀ recevoir en fin de mois : ${fmt(t.aRemettre)} ${c.currency}\n— ${c.name}${c.phones ? ` (${c.phones})` : ""}`;
    window.open(`https://wa.me/${cl.phone.replace(/\D/g, "")}?text=${encodeURIComponent(msg)}`, "_blank");
  };

  const clients = st.clients.filter((x) => x.name.toLowerCase().includes(q.toLowerCase()) || String(x.num) === q);
  const month$ = useMemo(() => {
    let verse = 0, commission = 0, avances = 0, aRemettre = 0, todayCash = 0;
    for (const cl of st.clients) {
      const card = cardOf(cl.id), t = totals(card, cl, c);
      verse += t.verse; commission += t.commission; avances += t.avances; aRemettre += t.aRemettre;
      todayCash += Object.values(card.days).filter((d) => d === today).length * cl.mise;
    }
    return { verse, commission, avances, aRemettre, todayCash };
  }, [st, month]); // eslint-disable-line react-hooks/exhaustive-deps

  const open = st.clients.find((x) => x.id === openId);
  const openCard = open ? cardOf(open.id) : null;
  const openT = open && openCard ? totals(openCard, open, c) : null;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex gap-1 rounded-lg bg-paper p-1">
          {([["tournee", "Tournée du jour"], ["clients", `Clients (${st.clients.length})`], ["bilan", "Bilan du mois"], ["reglages", "Mes réglages"]] as const).map(([k, n]) => (
            <button key={k} onClick={() => setTab(k)} className={`rounded-md px-3 py-2 text-sm font-semibold ${tab === k ? "bg-white text-brand shadow-sm" : "text-muted"}`}>{n}</button>
          ))}
        </div>
        <input type="month" className="field ml-auto w-auto" value={month} onChange={(e) => setMonth(e.target.value || curMonth())} aria-label="Mois" />
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {[["Encaissé aujourd'hui", month$.todayCash], ["Total versé ce mois", month$.verse], ["Vos commissions", month$.commission], ["À remettre aux clients", month$.aRemettre]].map(([l, v]) => (
          <div key={l as string} className="rounded-xl border border-line bg-white p-4">
            <p className="text-xs font-medium uppercase tracking-wide text-muted">{l}</p>
            <p className="mt-1 text-xl font-bold">{fmt(v as number)} <span className="text-sm">{c.currency}</span></p>
          </div>
        ))}
      </div>

      {tab === "reglages" && (
        <div className="grid gap-3 rounded-xl border border-line p-4 md:grid-cols-2">
          <p className="md:col-span-2 font-semibold">Vos informations (imprimées sur les cartes)</p>
          <label><span className="label">Nom du collecteur / de la tontine</span><input className="field" value={c.name} onChange={(e) => setSt({ ...st, collector: { ...c, name: e.target.value } })} placeholder="Tontine Mamadou" /></label>
          <label><span className="label">Téléphone(s)</span><input className="field" value={c.phones} onChange={(e) => setSt({ ...st, collector: { ...c, phones: e.target.value } })} placeholder="620 00 00 00 / 655 00 00 00" /></label>
          <label><span className="label">Zone / marché</span><input className="field" value={c.zone} onChange={(e) => setSt({ ...st, collector: { ...c, zone: e.target.value } })} placeholder="Marché de Madina" /></label>
          <label><span className="label">Monnaie</span><select className="field" value={c0.currency === "FCFA" ? "XOF" : c0.currency} onChange={(e) => setSt({ ...st, collector: { ...c0, currency: e.target.value } })}>{MONEYS.filter((m) => !["USD", "CNY", "AED"].includes(m.code)).map((m) => <option key={m.code} value={m.code}>{m.flag} {m.name}</option>)}</select></label>
          <label><span className="label">Votre commission par mois (en nombre de jours de mise)</span>
            <input className="field" type="number" min={0} max={5} value={c.commissionDays} onChange={(e) => setSt({ ...st, collector: { ...c, commissionDays: Math.max(0, +e.target.value) } })} /></label>
          <label><span className="label">Note en bas de la carte</span><input className="field" value={c.note} onChange={(e) => setSt({ ...st, collector: { ...c, note: e.target.value } })} /></label>
          <p className="md:col-span-2 text-xs text-muted">Exemple : un client verse 2 000 {c.currency} par jour pendant 31 jours = 62 000 {c.currency}. Avec 1 jour de commission, vous gardez 2 000 {c.currency} et il reçoit 60 000 {c.currency}.</p>
          <button className="btn md:col-span-2 md:w-fit" onClick={() => setTab("clients")}>Enregistrer et ajouter mes clients →</button>
        </div>
      )}

      {tab === "clients" && (
        <div className="space-y-4">
          <div className="grid gap-2 rounded-xl border border-line p-4 md:grid-cols-[1fr_180px_160px_auto]">
            <input className="field" placeholder="Nom du client (ex. Fatoumata Mara)" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            <input className="field" placeholder="Téléphone" inputMode="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            <input className="field" placeholder={`Mise / jour (${c.currency})`} inputMode="numeric" value={form.mise} onChange={(e) => setForm({ ...form, mise: e.target.value })} onKeyDown={(e) => e.key === "Enter" && addClient()} />
            <button className="btn" onClick={addClient}>+ Ajouter</button>
          </div>
          <input className="field" placeholder="Rechercher un client (nom ou n° de carte)" value={q} onChange={(e) => setQ(e.target.value)} />
          <div className="overflow-x-auto rounded-xl border border-line bg-white">
            <table className="w-full min-w-[640px] text-sm">
              <thead className="bg-paper text-left text-muted"><tr><th className="p-3">N°</th><th className="p-3">Client</th><th className="p-3">Mise/jour</th><th className="p-3">Jours payés</th><th className="p-3">Total versé</th><th className="p-3">À recevoir</th><th></th></tr></thead>
              <tbody>
                {clients.map((cl) => { const t = totals(cardOf(cl.id), cl, c); return (
                  <tr key={cl.id} className="cursor-pointer border-t border-line hover:bg-paper" onClick={() => setOpenId(cl.id)}>
                    <td className="p-3 font-semibold">{cl.num}</td><td className="p-3">{cl.name}<div className="text-xs text-muted">{cl.phone}</div></td>
                    <td className="p-3">{fmt(cl.mise)}</td><td className="p-3">{t.paidDays}/{daysIn(month)}</td><td className="p-3">{fmt(t.verse)}</td><td className="p-3 font-semibold text-brand-dark">{fmt(t.aRemettre)}</td>
                    <td className="p-3 text-right text-brand">Ouvrir la carte →</td>
                  </tr>
                ); })}
                {clients.length === 0 && <tr><td colSpan={7} className="p-6 text-center text-muted">Aucun client pour l&apos;instant. Ajoutez-en un ci-dessus.</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === "tournee" && (
        <div className="space-y-3">
          {!isCurrent && <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">Vous regardez {monthLabel(month)}. La tournée du jour concerne le mois en cours.</p>}
          <input className="field" placeholder="Rechercher un client…" value={q} onChange={(e) => setQ(e.target.value)} />
          <p className="text-sm text-muted">{st.clients.filter(paidToday).length} / {st.clients.length} clients ont versé aujourd&apos;hui ({dayNum} {MOIS[+today.slice(5, 7) - 1].toLowerCase()}).</p>
          <div className="grid gap-3 md:grid-cols-2">
            {clients.map((cl) => { const card = cardOf(cl.id), t = totals(card, cl, c), done = paidToday(cl); return (
              <div key={cl.id} className={`flex items-center gap-3 rounded-xl border p-3 ${done ? "border-brand bg-brand-soft" : "border-line bg-white"}`}>
                <div className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-white font-bold text-brand">{cl.num}</div>
                <button className="min-w-0 flex-1 text-left" onClick={() => setOpenId(cl.id)}>
                  <p className="truncate font-semibold">{cl.name}</p>
                  <p className="text-xs text-muted">{fmt(cl.mise)} {c.currency}/jour · {t.paidDays} jour(s) · {fmt(t.verse)} {c.currency}</p>
                </button>
                {done ? <span className="text-sm font-semibold text-brand-dark">✓ Payé</span> : (
                  <div className="flex gap-1">
                    <button className="btn px-3 py-2 text-sm" onClick={() => collect(cl, 1)} disabled={!isCurrent || !!card.closed}>Encaisser</button>
                    <button className="btn-ghost px-2 py-2 text-xs" title="Le client paie plusieurs jours d'un coup" onClick={() => { const n = Number(prompt("Combien de jours le client paie-t-il ?", "2")); if (n > 0) collect(cl, n); }} disabled={!isCurrent || !!card.closed}>+j</button>
                  </div>
                )}
              </div>
            ); })}
          </div>
          {st.clients.length === 0 && <p className="py-6 text-center text-muted">Ajoutez vos clients dans l&apos;onglet « Clients ».</p>}
        </div>
      )}

      {tab === "bilan" && (
        <div className="space-y-4">
          <div className="overflow-x-auto rounded-xl border border-line bg-white">
            <table className="w-full min-w-[640px] text-sm">
              <thead className="bg-paper text-left text-muted"><tr><th className="p-3">Client</th><th className="p-3 text-right">Versé</th><th className="p-3 text-right">Commission</th><th className="p-3 text-right">Avances</th><th className="p-3 text-right">À remettre</th><th className="p-3">État</th></tr></thead>
              <tbody>
                {st.clients.map((cl) => { const card = cardOf(cl.id), t = totals(card, cl, c); return (
                  <tr key={cl.id} className="border-t border-line">
                    <td className="p-3">N°{cl.num} · {cl.name}</td><td className="p-3 text-right">{fmt(t.verse)}</td><td className="p-3 text-right">{fmt(t.commission)}</td><td className="p-3 text-right">{fmt(t.avances)}</td>
                    <td className="p-3 text-right font-semibold">{fmt(t.aRemettre)}</td>
                    <td className="p-3">{card.closed ? <span className="text-brand-dark">Remis le {card.closed.split("-").reverse().join("/")}</span> : <button className="text-brand underline" onClick={() => confirm(`Remettre ${fmt(t.aRemettre)} ${c.currency} à ${cl.name} et clôturer sa carte ?`) && putCard({ ...card, closed: today })}>Clôturer et payer</button>}</td>
                  </tr>
                ); })}
              </tbody>
              <tfoot className="border-t-2 border-line font-bold"><tr><td className="p-3">Total {monthLabel(month)}</td><td className="p-3 text-right">{fmt(month$.verse)}</td><td className="p-3 text-right text-brand-dark">{fmt(month$.commission)}</td><td className="p-3 text-right">{fmt(month$.avances)}</td><td className="p-3 text-right">{fmt(month$.aRemettre)}</td><td></td></tr></tfoot>
            </table>
          </div>
          <div className="flex flex-wrap gap-3">
            <button className="btn-ghost text-sm" onClick={() => download(new Blob([JSON.stringify(st, null, 2)], { type: "application/json" }), `tontine-${today}.json`)}>Sauvegarder (fichier)</button>
            <label className="btn-ghost cursor-pointer text-sm">Restaurer<input type="file" accept="application/json" className="hidden" onChange={(e) => e.target.files?.[0]?.text().then((t) => { try { const s = JSON.parse(t); if (s.clients) setSt(s); } catch { alert("Fichier invalide"); } })} /></label>
            <p className="self-center text-xs text-muted">Sauvegardez régulièrement : les données sont dans ce téléphone. La synchronisation en ligne arrive avec l&apos;Espace Pro.</p>
          </div>
        </div>
      )}

      {open && openCard && openT && (
        <div className="fixed inset-0 z-40 flex items-start justify-center overflow-y-auto bg-black/40 p-4" onClick={() => setOpenId(null)}>
          <div className="w-full max-w-3xl rounded-2xl bg-white p-5 shadow-xl" onClick={(e) => e.stopPropagation()}>
            <div className="mb-3 flex items-start justify-between">
              <div><p className="text-xl font-bold">N°{open.num} · {open.name}</p><p className="text-sm text-muted">{fmt(open.mise)} {c.currency}/jour · {monthLabel(month)}{openCard.closed ? " · carte clôturée" : ""}</p></div>
              <button className="text-2xl text-muted" onClick={() => setOpenId(null)} aria-label="Fermer">×</button>
            </div>
            <p className="mb-2 text-sm text-muted">Touchez un jour pour le cocher ou le décocher.</p>
            <div className="relative">
              <div className="w-full" dangerouslySetInnerHTML={{ __html: cardSvg(st, open, openCard).replace('width="900" height="600"', 'width="100%"') }} />
              <div className="absolute grid" style={{ left: `${(60 / 900) * 100}%`, top: `${(250 / 600) * 100}%`, width: `${(780 / 900) * 100}%`, height: `${(184 / 600) * 100}%`, gridTemplateColumns: "repeat(10, 1fr)", gridTemplateRows: "repeat(4, 1fr)" }}>
                {Array.from({ length: 31 }, (_, i) => i + 1).map((d) => (
                  <button key={d} aria-label={`Jour ${d}`} onClick={() => toggleDay(open, d)} style={d === 31 ? { gridColumn: 10, gridRow: 4 } : undefined} className="hover:bg-white/30" />
                ))}
              </div>
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-4">
              {[["Total versé", openT.verse], ["Commission", openT.commission], ["Avances", openT.avances], ["À recevoir", openT.aRemettre]].map(([l, v]) => (
                <div key={l as string} className="rounded-lg bg-paper p-3"><p className="text-xs text-muted">{l}</p><p className="font-bold">{fmt(v as number)} {c.currency}</p></div>
              ))}
            </div>
            <p className="mt-2 text-xs text-muted">Soit {enLettres(openT.aRemettre)} {moneyWords(c.currency === "FCFA" ? "XOF" : c.currency)} à remettre en fin de mois.</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <button className="btn" onClick={() => svgToPng(cardSvg(st, open, openCard), `carte-tontine-${open.num}-${month}.png`)}>Télécharger la carte (image)</button>
              {open.phone && <button className="btn-ghost" onClick={() => share(open)}>Envoyer le relevé sur WhatsApp</button>}
              <button className="btn-ghost" disabled={!!openCard.closed} onClick={() => { const a = Number(prompt(`Montant de l'avance (${c.currency}) :`) || 0); if (a > 0) putCard({ ...openCard, avances: [...openCard.avances, { date: today, amount: a }] }); }}>+ Avance</button>
              <button className="btn-ghost text-red-600" onClick={() => { if (confirm(`Supprimer le client ${open.name} et toutes ses cartes ?`)) { setSt((s) => ({ ...s, clients: s.clients.filter((x) => x.id !== open.id), cards: s.cards.filter((k) => k.clientId !== open.id) })); setOpenId(null); } }}>Supprimer</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
