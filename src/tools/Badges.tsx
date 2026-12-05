"use client";
import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { load, save } from "@/lib/storage";
import A4Preview from "@/components/A4Preview";
import DocActions from "@/components/DocActions";

// Badges nominatifs : nom, fonction, organisation, QR, pour conférences et formations.
interface Person { id: string; nom: string; fonction: string; orga: string }
interface Data { event: string; logo: string; color: string; qr: boolean; people: Person[] }
const uid = () => Math.random().toString(36).slice(2, 9);
const DEF: Data = { event: "", logo: "", color: "#0a4aa3", qr: true, people: [] };
const COLORS = ["#0a4aa3", "#111827", "#14532d", "#7c2d12", "#5b21b6", "#0f766e"];
const vcard = (p: Person) => `BEGIN:VCARD\nVERSION:3.0\nN:${p.nom}\nFN:${p.nom}\n${p.orga ? "ORG:" + p.orga + "\n" : ""}${p.fonction ? "TITLE:" + p.fonction + "\n" : ""}END:VCARD`;

export default function Badges() {
  const [d, setD] = useState<Data>(DEF);
  const [qrs, setQrs] = useState<Record<string, string>>({});
  useEffect(() => { setD({ ...DEF, ...load<Partial<Data>>("badges", {}) }); }, []);
  const up = (p: Partial<Data>) => { const n = { ...d, ...p }; setD(n); save("badges", n); };
  const add = () => up({ people: [...d.people, { id: uid(), nom: "", fonction: "", orga: "" }] });
  const upP = (id: string, p: Partial<Person>) => up({ people: d.people.map((x) => x.id === id ? { ...x, ...p } : x) });
  const del = (id: string) => up({ people: d.people.filter((x) => x.id !== id) });
  const logoUp = (f?: File) => { if (!f) return; const r = new FileReader(); r.onload = () => { const i = new Image(); i.onload = () => { const k = Math.min(1, 300 / Math.max(i.width, i.height)); const c = document.createElement("canvas"); c.width = i.width * k; c.height = i.height * k; c.getContext("2d")!.drawImage(i, 0, 0, c.width, c.height); up({ logo: c.toDataURL("image/png") }); }; i.src = r.result as string; }; r.readAsDataURL(f); };

  useEffect(() => { let on = true; (async () => { if (!d.qr) { setQrs({}); return; } const m: Record<string, string> = {}; for (const p of d.people) if (p.nom) m[p.id] = await QRCode.toDataURL(vcard(p), { margin: 0, width: 180 }); if (on) setQrs(m); })(); return () => { on = false; }; }, [d.people, d.qr]);

  const Paper = () => (
    <div style={{ padding: "8mm", fontFamily: "Arial, Helvetica, sans-serif", color: "#1c1917", minHeight: "297mm", display: "flex", flexWrap: "wrap", gap: "4mm", alignContent: "flex-start" }}>
      {d.people.filter((p) => p.nom || p.fonction || p.orga).map((p) => (
        <div key={p.id} style={{ width: "90mm", height: "55mm", border: "1px solid #d6d3d1", borderRadius: "3mm", overflow: "hidden", display: "flex", flexDirection: "column", breakInside: "avoid" }}>
          <div style={{ background: d.color, color: "#fff", padding: "2mm 4mm", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <span style={{ fontSize: "8pt", fontWeight: 700, letterSpacing: "0.03em" }}>{d.event || "ÉVÉNEMENT"}</span>
            {d.logo && <img src={d.logo} alt="" style={{ height: "7mm", maxWidth: "26mm", objectFit: "contain" }} />}
          </div>
          <div style={{ flex: 1, display: "flex", alignItems: "center", gap: "4mm", padding: "3mm 4mm" }}>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: "15pt", fontWeight: 800, lineHeight: 1.1 }}>{p.nom || "Nom Prénom"}</div>
              {p.fonction && <div style={{ fontSize: "10pt", color: d.color, fontWeight: 600 }}>{p.fonction}</div>}
              {p.orga && <div style={{ fontSize: "9pt", color: "#57534e" }}>{p.orga}</div>}
            </div>
            {d.qr && qrs[p.id] && <img src={qrs[p.id]} alt="" style={{ width: "18mm", height: "18mm" }} />}
          </div>
        </div>
      ))}
    </div>
  );

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,340px)_minmax(0,1fr)]">
      <div className="space-y-3">
        <label className="block"><span className="label">Nom de l&apos;événement</span><input className="field" value={d.event} onChange={(e) => up({ event: e.target.value })} placeholder="Ex. Forum des entrepreneurs" /></label>
        <div className="grid grid-cols-2 gap-3">
          <label className="block"><span className="label">Logo</span><input type="file" accept="image/*" className="text-sm" onChange={(e) => logoUp(e.target.files?.[0])} />{d.logo && <button className="ml-2 text-xs underline" onClick={() => up({ logo: "" })}>retirer</button>}</label>
          <label className="flex items-end gap-2 pb-2 text-sm"><input type="checkbox" checked={d.qr} onChange={(e) => up({ qr: e.target.checked })} /> QR contact sur le badge</label>
        </div>
        <div><p className="label">Couleur</p><div className="flex gap-2">{COLORS.map((c) => <button key={c} onClick={() => up({ color: c })} className={`h-7 w-7 rounded-full border-2 ${d.color === c ? "border-brand ring-2 ring-brand/30" : "border-line"}`} style={{ background: c }} />)}</div></div>
        <div className="flex items-center justify-between"><span className="label mb-0">Participants</span><button className="text-sm text-brand underline" onClick={add}>+ Ajouter</button></div>
        {d.people.map((p) => (
          <div key={p.id} className="space-y-1 rounded-lg border border-line p-2">
            <div className="flex gap-2"><input className="field" value={p.nom} onChange={(e) => upP(p.id, { nom: e.target.value })} placeholder="Nom complet" /><button className="text-muted hover:text-red-600" onClick={() => del(p.id)}>✕</button></div>
            <div className="grid grid-cols-2 gap-2"><input className="field" value={p.fonction} onChange={(e) => upP(p.id, { fonction: e.target.value })} placeholder="Fonction" /><input className="field" value={p.orga} onChange={(e) => upP(p.id, { orga: e.target.value })} placeholder="Organisation" /></div>
          </div>
        ))}
        {d.people.length === 0 && <p className="text-sm text-muted">Ajoutez des participants pour générer la planche de badges.</p>}
      </div>
      <div>
        <A4Preview sign="badges"><Paper /></A4Preview>
        <DocActions name={`badges-${(d.event || "evenement").replace(/\s+/g, "-")}`} />
        <p className="mt-2 text-xs text-muted">Imprimez puis découpez. Format badge standard (90 × 55 mm).</p>
      </div>
    </div>
  );
}
