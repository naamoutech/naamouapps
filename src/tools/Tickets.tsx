"use client";
import { useEffect, useMemo, useState } from "react";
import QRCode from "qrcode";
import { load, save } from "@/lib/storage";
import A4Preview from "@/components/A4Preview";
import DocActions from "@/components/DocActions";
import Scanner from "./tontine/Scanner";

// Billetterie : générer des billets avec QR code et contrôler les entrées.
interface Data { nom: string; date: string; lieu: string; type: string; prix: string; prefix: string; qty: number }
const DEF: Data = { nom: "", date: "", lieu: "", type: "Entrée", prix: "", prefix: "", qty: 20 };
const slugify = (s: string) => (s || "EVT").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6) || "EVT";
const payload = (prefix: string, code: string) => `BILLET|${prefix}|${code}`;

export default function Tickets() {
  const [d, setD] = useState<Data>(DEF);
  const [tab, setTab] = useState<"billets" | "controle">("billets");
  const [qrs, setQrs] = useState<Record<string, string>>({});
  const [scan, setScan] = useState(false);
  const [used, setUsed] = useState<string[]>([]);
  const [last, setLast] = useState<{ status: "ok" | "used" | "bad"; code: string } | null>(null);

  useEffect(() => { const s = load<Partial<Data>>("billetterie", {}); setD({ ...DEF, ...s }); }, []);
  const prefix = d.prefix || slugify(d.nom);
  useEffect(() => { setUsed(load<string[]>("billetterie-used-" + prefix, [])); }, [prefix]);
  const up = (p: Partial<Data>) => { const n = { ...d, ...p }; setD(n); save("billetterie", n); };

  const codes = useMemo(() => Array.from({ length: Math.min(500, Math.max(1, d.qty)) }, (_, i) => `${prefix}-${String(i + 1).padStart(4, "0")}`), [prefix, d.qty]);
  useEffect(() => { let on = true; (async () => { const map: Record<string, string> = {}; for (const c of codes) map[c] = await QRCode.toDataURL(payload(prefix, c), { margin: 0, width: 220, errorCorrectionLevel: "M" }); if (on) setQrs(map); })(); return () => { on = false; }; }, [codes, prefix]);

  const markUsed = (code: string) => { const n = [...new Set([...used, code])]; setUsed(n); save("billetterie-used-" + prefix, n); };
  const onScan = (text: string) => {
    setScan(false);
    const parts = text.split("|");
    if (parts[0] !== "BILLET" || parts[1] !== prefix || !codes.includes(parts[2])) { setLast({ status: "bad", code: parts[2] || text }); return; }
    if (used.includes(parts[2])) { setLast({ status: "used", code: parts[2] }); return; }
    markUsed(parts[2]); setLast({ status: "ok", code: parts[2] });
  };

  const Paper = () => (
    <div style={{ padding: "10mm", fontFamily: "Arial, Helvetica, sans-serif", color: "#1c1917", minHeight: "297mm", display: "flex", flexWrap: "wrap", gap: "4mm", alignContent: "flex-start" }}>
      {codes.map((c) => (
        <div key={c} style={{ width: "88mm", border: "1px dashed #a8a29e", borderRadius: "4mm", padding: "4mm", display: "flex", gap: "4mm", alignItems: "center", breakInside: "avoid" }}>
          <img src={qrs[c] || ""} alt="" style={{ width: "26mm", height: "26mm" }} />
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 800, fontSize: "11pt" }}>{d.nom || "Événement"}</div>
            <div style={{ fontSize: "8.5pt", color: "#57534e" }}>{[d.date, d.lieu].filter(Boolean).join(" · ")}</div>
            <div style={{ marginTop: "1.5mm", fontSize: "9.5pt" }}>{d.type}{d.prix ? ` — ${d.prix}` : ""}</div>
            <div style={{ marginTop: "1mm", fontFamily: "monospace", fontSize: "9pt", letterSpacing: "0.05em" }}>{c}</div>
          </div>
        </div>
      ))}
    </div>
  );

  return (
    <div>
      <div className="mb-4 flex gap-1 rounded-lg bg-paper p-1 sm:w-fit">
        {([["billets", "Billets"], ["controle", "Contrôle des entrées"]] as const).map(([k, l]) => <button key={k} onClick={() => setTab(k)} className={`rounded-md px-3 py-1.5 text-sm font-semibold ${tab === k ? "bg-white text-brand shadow-sm" : "text-muted"}`}>{l}</button>)}
      </div>

      {tab === "billets" ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,320px)_minmax(0,1fr)]">
          <div className="space-y-3">
            <label className="block"><span className="label">Événement</span><input className="field" value={d.nom} onChange={(e) => up({ nom: e.target.value })} placeholder="Ex. Concert, mariage, conférence" /></label>
            <div className="grid grid-cols-2 gap-3"><label className="block"><span className="label">Date</span><input className="field" value={d.date} onChange={(e) => up({ date: e.target.value })} /></label><label className="block"><span className="label">Lieu</span><input className="field" value={d.lieu} onChange={(e) => up({ lieu: e.target.value })} /></label></div>
            <div className="grid grid-cols-2 gap-3"><label className="block"><span className="label">Type de billet</span><input className="field" value={d.type} onChange={(e) => up({ type: e.target.value })} /></label><label className="block"><span className="label">Prix (facultatif)</span><input className="field" value={d.prix} onChange={(e) => up({ prix: e.target.value })} placeholder="Ex. 50 000 GNF" /></label></div>
            <label className="block"><span className="label">Nombre de billets : {d.qty}</span><input type="range" min={1} max={200} value={d.qty} onChange={(e) => up({ qty: Number(e.target.value) })} className="w-full" /></label>
            <p className="text-xs text-muted">Chaque billet porte un code unique ({prefix}-0001…) et son QR code. Au contrôle, un billet déjà scanné est refusé.</p>
          </div>
          <div>
            <A4Preview sign="billetterie"><Paper /></A4Preview>
            <DocActions name={`billets-${prefix}`} />
          </div>
        </div>
      ) : (
        <div className="mx-auto max-w-md space-y-4">
          <div className="rounded-xl border border-line bg-paper p-4 text-center">
            <p className="text-sm text-muted">{d.nom || "Événement"} — {prefix}</p>
            <p className="mt-1 text-2xl font-extrabold text-brand">{used.length} <span className="text-base font-normal text-muted">entrée(s) validée(s)</span></p>
          </div>
          <button className="btn w-full" onClick={() => { setLast(null); setScan(true); }}>📷 Scanner un billet</button>
          {last && (
            <div className={`rounded-xl p-4 text-center font-semibold ${last.status === "ok" ? "bg-green-50 text-green-700" : last.status === "used" ? "bg-amber-50 text-amber-800" : "bg-red-50 text-red-700"}`}>
              {last.status === "ok" ? "✅ Billet valide — entrée autorisée" : last.status === "used" ? "⚠️ Déjà utilisé — refusé" : "❌ Billet invalide"}<div className="mt-1 font-mono text-sm">{last.code}</div>
            </div>
          )}
          <button className="btn-ghost w-full text-sm" onClick={() => { if (confirm("Réinitialiser le compteur d'entrées de cet événement ?")) { setUsed([]); save("billetterie-used-" + prefix, []); } }}>Réinitialiser les entrées</button>
          {scan && <Scanner onResult={onScan} onClose={() => setScan(false)} />}
        </div>
      )}
    </div>
  );
}
