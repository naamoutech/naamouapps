"use client";
import { useEffect, useMemo, useState } from "react";
import { load, save } from "@/lib/storage";
import { download, enLettres } from "@/lib/format";
import { MONEYS, moneyLabel, moneyWords } from "@/lib/africa";
import QRCode from "qrcode";
import Scanner from "./tontine/Scanner";

interface Collector { name: string; phones: string; zone: string; currency: string; commissionDays: number; note: string; cardColor?: string }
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
const EMPTY: Store = { collector: { name: "", phones: "", zone: "", currency: "GNF", commissionDays: 1, note: "Qui perd sa carte, perd son argent" }, clients: [], cards: [] };

function totals(card: Card, client: Client, c: Collector) {
  const paidDays = Object.keys(card.days).length;
  const verse = paidDays * client.mise;
  const commission = Math.min(verse, c.commissionDays * client.mise);
  const avances = card.avances.reduce((a, x) => a + x.amount, 0);
  return { paidDays, verse, commission, avances, aRemettre: Math.max(0, verse - commission - avances) };
}

// QR code de la carte : il porte les infos du client, pour que le scan ouvre sa fiche
// sur n'importe quel téléphone du collecteur, même si la carte n'y est pas encore enregistrée.
const ORIGIN = () => (typeof location !== "undefined" ? location.origin : "https://naamouapps.com");
const b64url = (s: string) => btoa(unescape(encodeURIComponent(s))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
export const decodeCard = (raw: string): CardPayload | null => {
  try { const j = decodeURIComponent(escape(atob(raw.replace(/-/g, "+").replace(/_/g, "/")))); const o = JSON.parse(j); return o && o.i ? o : null; } catch { return null; }
};
interface CardPayload { i: string; n: number; m: string; p: string; d: number; c: string; k: string; h: string }
const cardUrl = (st: Store, cl: Client) => {
  const o: CardPayload = { i: cl.id, n: cl.num, m: cl.name, p: cl.phone, d: cl.mise, c: st.collector.currency, k: st.collector.name, h: st.collector.phones };
  return `${ORIGIN()}/commerce/tontine-journaliere/?c=${b64url(JSON.stringify(o))}`;
};
function qrSvg(text: string, x: number, y: number, size: number) {
  const q = QRCode.create(text, { errorCorrectionLevel: "M" }), n = q.modules.size, m = size / (n + 2);
  let d = "";
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.modules.get(r, c)) d += `M${(x + (c + 1) * m).toFixed(2)} ${(y + (r + 1) * m).toFixed(2)}h${m.toFixed(2)}v${m.toFixed(2)}h-${m.toFixed(2)}z`;
  return `<rect x="${x}" y="${y}" width="${size}" height="${size}" rx="6" fill="#fff"/><path d="${d}" fill="#0f172a"/>`;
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
  <rect width="${W}" height="${H}" rx="18" fill="${st.collector.cardColor || "#bfe3f5"}"/><rect x="10" y="10" width="${W - 20}" height="${H - 20}" rx="14" fill="none" stroke="#0f172a" stroke-width="2"/>
  <text x="${W / 2}" y="62" font-size="44" font-weight="900" text-anchor="middle" fill="#0f172a">CARTE TONTINE</text>
  ${qrSvg(cardUrl(st, client), 778, 22, 100)}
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

// Étiquette QR à coller sur la carte papier du client
const stickerSvg = (st: Store, cl: Client, collector: string) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 360" width="300" height="360" font-family="Arial, Helvetica, sans-serif">
  <rect width="300" height="360" rx="16" fill="#fff" stroke="#0a4aa3" stroke-width="4"/>
  ${qrSvg(cardUrl(st, cl), 30, 20, 240)}
  <text x="150" y="292" font-size="24" font-weight="900" text-anchor="middle" fill="#0a4aa3">Carte N° ${cl.num}</text>
  <text x="150" y="320" font-size="17" text-anchor="middle" fill="#0f172a">${cl.name.replace(/&/g, "&amp;").replace(/</g, "&lt;").slice(0, 28)}</text>
  <text x="150" y="344" font-size="13" text-anchor="middle" fill="#64748b">${collector.replace(/&/g, "&amp;").replace(/</g, "&lt;").slice(0, 34)}</text>
</svg>`;

const svgToPng = (svg: string, name: string, w = 1800, h = 1200) => {
  const img = new Image();
  img.onload = () => {
    const c = document.createElement("canvas"); c.width = w; c.height = h;
    c.getContext("2d")!.drawImage(img, 0, 0, w, h);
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
  const [payId, setPayId] = useState<string | null>(null);
  const [payAmount, setPayAmount] = useState("");
  const [payDone, setPayDone] = useState<string | null>(null);
  const [scan, setScan] = useState(false);
  const [unknown, setUnknown] = useState(false);

  useEffect(() => { const s = load<Store>("tontine", EMPTY); setSt({ ...EMPTY, ...s, collector: { ...EMPTY.collector, ...s.collector } }); setReady(true); }, []);
  useEffect(() => { if (ready) save("tontine", st); }, [st, ready]);
  useEffect(() => { if (ready && !st.collector.name) setTab("reglages"); }, [ready]); // eslint-disable-line react-hooks/exhaustive-deps
  // Ouverture par le QR code de la carte. Le QR porte les infos du client :
  // si la carte n'existe pas encore sur ce téléphone, on la crée à partir du QR.
  const openClient = (id: string, mise: number) => { setTab("tournee"); setMonth(curMonth()); setPayId(id); setPayAmount(mise ? String(mise) : ""); setPayDone(null); };
  const openFromQr = (id: string) => {
    const cl = st.clients.find((x) => x.id === id);
    if (!cl) { setUnknown(true); return; }
    openClient(cl.id, cl.mise);
  };
  const openFromPayload = (raw: string) => {
    const o = decodeCard(raw);
    if (!o) { setUnknown(true); return; }
    setSt((s) => {
      if (s.clients.some((x) => x.id === o.i)) return s;
      const num = o.n || (s.clients.reduce((mx, x) => Math.max(mx, x.num), 0) + 1);
      const client: Client = { id: o.i, num, name: o.m || `Client ${num}`, phone: o.p || "", mise: o.d || 0, created: todayIso() };
      const collector = s.collector.name ? s.collector : { ...s.collector, name: o.k || "", phones: o.h || "", currency: o.c || s.collector.currency };
      return { ...s, clients: [...s.clients, client], collector };
    });
    openClient(o.i, o.d || 0);
  };
  useEffect(() => {
    if (!ready) return;
    const sp = new URLSearchParams(location.search);
    const payload = sp.get("c"), id = sp.get("carte");
    if (!payload && !id) return;
    history.replaceState(null, "", location.pathname);
    if (payload) openFromPayload(payload); else if (id) openFromQr(id);
  }, [ready]); // eslint-disable-line react-hooks/exhaustive-deps
  const onScan = (text: string) => {
    setScan(false);
    const cm = text.match(/[?&]c=([^&\s]+)/);
    if (cm) { openFromPayload(cm[1]); return; }
    const m = text.match(/[?&]carte=([\w-]+)/);
    if (m) openFromQr(m[1]); else setUnknown(true);
  };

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
  // Versement par QR : le montant saisi est converti en jours de mise (mois en cours)
  const payByAmount = (cl: Client, amount: number) => {
    const m = curMonth(), card = cardOf(cl.id, m); if (card.closed) return 0;
    const days = { ...card.days }; let left = Math.floor(amount / cl.mise), n = 0;
    for (let d = 1; d <= daysIn(m) && left > 0; d++) if (!days[d]) { days[d] = today; left--; n++; }
    putCard({ ...card, days });
    return n;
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
        <div className="flex flex-wrap gap-1 rounded-lg bg-paper p-1">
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
          <div><span className="label">Couleur des cartes</span>
            <div className="flex flex-wrap items-center gap-2">{["#bfe3f5", "#fde68a", "#bbf7d0", "#fecaca", "#e9d5ff", "#ffffff"].map((col) => <button key={col} onClick={() => setSt({ ...st, collector: { ...c0, cardColor: col } })} className={`h-9 w-9 rounded-full border-2 ${(c0.cardColor || "#bfe3f5") === col ? "border-brand ring-2 ring-brand/30" : "border-line"}`} style={{ background: col }} aria-label={col} />)}
              <input type="color" value={c0.cardColor || "#bfe3f5"} onChange={(e) => setSt({ ...st, collector: { ...c0, cardColor: e.target.value } })} className="h-9 w-12 rounded border border-line" /></div></div>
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
          <div className="flex gap-2">
            <button className="btn whitespace-nowrap" onClick={() => setScan(true)} disabled={!st.clients.length}>📷 Scanner une carte</button>
            <input className="field" placeholder="Rechercher un client…" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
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
              <button className="btn-ghost" onClick={() => svgToPng(stickerSvg(st, open, c.name), `qr-carte-${open.num}.png`, 900, 1080)}>🔳 QR code à coller sur la carte</button>
              {open.phone && <button className="btn-ghost" onClick={() => share(open)}>Envoyer le relevé sur WhatsApp</button>}
              <button className="btn-ghost" disabled={!!openCard.closed} onClick={() => { const a = Number(prompt(`Montant de l'avance (${c.currency}) :`) || 0); if (a > 0) putCard({ ...openCard, avances: [...openCard.avances, { date: today, amount: a }] }); }}>+ Avance</button>
              <button className="btn-ghost text-red-600" onClick={() => { if (confirm(`Supprimer le client ${open.name} et toutes ses cartes ?`)) { setSt((s) => ({ ...s, clients: s.clients.filter((x) => x.id !== open.id), cards: s.cards.filter((k) => k.clientId !== open.id) })); setOpenId(null); } }}>Supprimer</button>
            </div>
          </div>
        </div>
      )}

      {scan && <Scanner onResult={onScan} onClose={() => setScan(false)} />}

      {unknown && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4" onClick={() => setUnknown(false)}>
          <div className="w-full max-w-sm rounded-2xl bg-white p-5 text-center shadow-xl">
            <p className="text-3xl">⚠️</p><p className="mt-2 font-bold">QR code non reconnu</p>
            <p className="mt-1 text-sm text-muted">Ce QR code est ancien ou abîmé. Rouvrez la fiche du client, générez un nouveau QR code (bouton « QR code à coller sur la carte ») et collez-le sur sa carte. Les nouveaux QR codes s&apos;ouvrent sur n&apos;importe quel téléphone.</p>
            <button className="btn mt-4" onClick={() => setUnknown(false)}>OK</button>
          </div>
        </div>
      )}

      {payId && (() => {
        const cl = st.clients.find((x) => x.id === payId); if (!cl) return null;
        const m = curMonth(), card = cardOf(cl.id, m), t = totals(card, cl, c);
        const amount = Number(payAmount.replace(/\s/g, "")) || 0, nDays = Math.floor(amount / cl.mise), rest = amount - nDays * cl.mise;
        const free = daysIn(m) - Object.keys(card.days).length;
        return (
          <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/40 p-4" onClick={() => setPayId(null)}>
            <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl" onClick={(e) => e.stopPropagation()}>
              <div className="flex items-start justify-between">
                <div><p className="text-sm font-semibold text-brand">Carte N°{cl.num} · {monthLabel(m)}</p><p className="text-xl font-bold">{cl.name}</p><p className="text-sm text-muted">Mise : {fmt(cl.mise)} {c.currency}/jour · {t.paidDays} jour(s) payé(s) · {fmt(t.verse)} {c.currency}</p></div>
                <button className="text-2xl text-muted" onClick={() => setPayId(null)} aria-label="Fermer">×</button>
              </div>
              {payDone ? (
                <div className="mt-5 rounded-xl bg-brand-soft p-4 text-center">
                  <p className="text-3xl">✅</p><p className="mt-1 font-bold text-brand-dark">{payDone}</p>
                  <p className="mt-1 text-sm">Total versé ce mois : <b>{fmt(t.verse)} {c.currency}</b> · À recevoir : <b>{fmt(t.aRemettre)} {c.currency}</b></p>
                  <div className="mt-4 flex flex-wrap justify-center gap-2">
                    <button className="btn" onClick={() => { setPayId(null); setScan(true); }}>📷 Carte suivante</button>
                    <button className="btn-ghost" onClick={() => { setPayId(null); setOpenId(cl.id); }}>Voir la carte</button>
                    {cl.phone && <button className="btn-ghost" onClick={() => share(cl)}>Relevé WhatsApp</button>}
                  </div>
                </div>
              ) : card.closed ? (
                <p className="mt-5 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">Cette carte est clôturée pour {monthLabel(m)}.</p>
              ) : (
                <>
                  {/* Nombre de jours de mise (1 à 30) */}
                  <div className="mt-5">
                    <span className="label">Nombre de jours de mise (1 à 30)</span>
                    <div className="flex items-center gap-2">
                      <button className="h-12 w-12 shrink-0 rounded-lg border border-line text-2xl font-bold hover:bg-paper" onClick={() => setPayAmount(String(Math.max(1, nDays - 1) * cl.mise))} aria-label="Moins un jour">−</button>
                      <input className="field h-12 text-center text-2xl font-bold" inputMode="numeric" value={nDays || ""} placeholder="0"
                        onChange={(e) => { const dd = Math.min(30, Math.max(0, parseInt(e.target.value.replace(/\D/g, "")) || 0)); setPayAmount(dd ? String(dd * cl.mise) : ""); }} />
                      <button className="h-12 w-12 shrink-0 rounded-lg border border-line text-2xl font-bold hover:bg-paper" onClick={() => setPayAmount(String(Math.min(30, nDays + 1) * cl.mise))} aria-label="Plus un jour">+</button>
                    </div>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {[1, 2, 3, 5, 7, 10, 15, 30].map((k) => <button key={k} className={`rounded-full border px-3 py-1 text-sm ${nDays === k ? "border-brand bg-brand text-white" : "border-line hover:bg-paper"}`} onClick={() => setPayAmount(String(k * cl.mise))}>{k} j</button>)}
                    </div>
                  </div>
                  <label className="mt-4 block"><span className="label">Montant versé ({c.currency})</span>
                    <input className="field text-2xl font-bold" inputMode="numeric" autoFocus value={payAmount} onChange={(e) => setPayAmount(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && nDays > 0 && free > 0) { const n = payByAmount(cl, amount); setPayDone(`${fmt(n * cl.mise)} ${c.currency} encaissés (${n} jour${n > 1 ? "s" : ""})`); } }} /></label>
                  <p className="mt-3 text-sm">{nDays > 0 ? <><b>{Math.min(nDays, free)} jour{Math.min(nDays, free) > 1 ? "s" : ""}</b> × {fmt(cl.mise)} = <b>{fmt(Math.min(nDays, free) * cl.mise)} {c.currency}</b></> : <span className="text-muted">Choisissez au moins 1 jour (mise : {fmt(cl.mise)} {c.currency}).</span>}
                    {rest > 0 && nDays > 0 && <span className="text-amber-700"> · {fmt(rest)} {c.currency} en trop, non comptés</span>}
                    {nDays > free && <span className="block text-amber-700">Il ne reste que {free} jour(s) libre(s) ce mois : {free} jour(s) seront cochés.</span>}</p>
                  <button className="btn mt-4 w-full py-3 text-lg" disabled={nDays < 1 || free < 1} onClick={() => { const n = payByAmount(cl, amount); setPayDone(`${fmt(n * cl.mise)} ${c.currency} encaissés (${n} jour${n > 1 ? "s" : ""})`); }}>✅ Valider le versement</button>
                </>
              )}
            </div>
          </div>
        );
      })()}
    </div>
  );
}
