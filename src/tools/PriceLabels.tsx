"use client";
import { useEffect, useState } from "react";
import { load, save } from "@/lib/storage";
import { money, num } from "@/lib/format";
import { moneyLabel, MONEYS } from "@/lib/africa";

// Étiquettes de prix à imprimer : planche A4 de pastilles nom + prix.
interface Item { id: string; name: string; price: number; qty: number }
interface Store { currency: string; shop: string; items: Item[] }
const uid = () => Math.random().toString(36).slice(2, 9);

export default function PriceLabels() {
  const [st, setSt] = useState<Store>({ currency: "GNF", shop: "", items: [] });
  const [f, setF] = useState({ name: "", price: "", qty: "1" });
  useEffect(() => { setSt(load("etiquettes", { currency: "GNF", shop: "", items: [] })); }, []);
  const persist = (s: Store) => { setSt(s); save("etiquettes", s); };
  const cur = moneyLabel(st.currency);
  const add = () => { const p = num(f.price); if (!f.name.trim() || !p) return; persist({ ...st, items: [...st.items, { id: uid(), name: f.name.trim(), price: p, qty: Math.max(1, parseInt(f.qty) || 1) }] }); setF({ name: "", price: "", qty: "1" }); };
  const del = (id: string) => persist({ ...st, items: st.items.filter((i) => i.id !== id) });

  const labels: Item[] = st.items.flatMap((i) => Array.from({ length: i.qty }, () => ({ ...i, id: uid() })));

  const print = () => {
    const html = `<!doctype html><html><head><meta charset="utf8"><title>Étiquettes</title><style>
      @page{size:A4;margin:8mm}*{box-sizing:border-box}body{margin:0;font-family:Arial,Helvetica,sans-serif}
      .grid{display:grid;grid-template-columns:repeat(3,1fr);gap:4mm}
      .lab{border:1px dashed #999;border-radius:6px;padding:6mm 4mm;text-align:center;page-break-inside:avoid}
      .shop{font-size:8pt;color:#666;text-transform:uppercase;letter-spacing:.05em}
      .name{font-size:12pt;font-weight:600;margin:2mm 0;min-height:11mm}
      .price{font-size:20pt;font-weight:800;color:#0a4aa3}
    </style></head><body><div class="grid">${labels.map((l) => `<div class="lab"><div class="shop">${(st.shop || "").replace(/</g, "")}</div><div class="name">${l.name.replace(/</g, "")}</div><div class="price">${money(l.price)} ${cur}</div></div>`).join("")}</div>
    <script>window.onload=function(){window.print()}</script></body></html>`;
    const w = window.open("", "_blank"); if (w) { w.document.write(html); w.document.close(); }
  };

  return (
    <div>
      <div className="flex flex-wrap gap-3">
        <input className="field flex-1" value={st.shop} onChange={(e) => persist({ ...st, shop: e.target.value })} placeholder="Nom de la boutique (facultatif, en haut de l'étiquette)" />
        <select className="field sm:w-40" value={st.currency} onChange={(e) => persist({ ...st, currency: e.target.value })}>{MONEYS.filter((m) => !["USD", "CNY", "AED"].includes(m.code)).map((m) => <option key={m.code} value={m.code}>{m.flag} {m.code}</option>)}</select>
      </div>
      <div className="mt-3 flex flex-col gap-2 sm:flex-row">
        <input className="field flex-1" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="Nom du produit" onKeyDown={(e) => e.key === "Enter" && add()} />
        <input className="field sm:w-32" inputMode="numeric" value={f.price} onChange={(e) => setF({ ...f, price: e.target.value })} placeholder="Prix" />
        <input className="field sm:w-24" inputMode="numeric" value={f.qty} onChange={(e) => setF({ ...f, qty: e.target.value })} placeholder="Nb" title="Nombre d'étiquettes" />
        <button className="btn whitespace-nowrap" onClick={add}>+ Ajouter</button>
      </div>

      <div className="mt-4 space-y-1">
        {st.items.map((i) => (
          <div key={i.id} className="flex items-center gap-2 border-b border-line py-1.5 text-sm">
            <span className="flex-1">{i.name}</span><span className="font-semibold">{money(i.price)} {cur}</span>
            <span className="text-muted">× {i.qty}</span>
            <button className="text-muted hover:text-red-600" onClick={() => del(i.id)}>✕</button>
          </div>
        ))}
        {st.items.length === 0 && <p className="text-sm text-muted">Ajoutez vos produits, puis imprimez la planche d&apos;étiquettes.</p>}
      </div>

      {labels.length > 0 && (
        <>
          <button className="btn mt-5" onClick={print}>🖨️ Imprimer {labels.length} étiquette{labels.length > 1 ? "s" : ""}</button>
          <div className="mt-4">
            <p className="label">Aperçu</p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {labels.slice(0, 9).map((l) => (
                <div key={l.id} className="rounded-lg border border-dashed border-line p-3 text-center">
                  {st.shop && <p className="text-[10px] uppercase tracking-wide text-muted">{st.shop}</p>}
                  <p className="my-1 font-semibold">{l.name}</p>
                  <p className="text-xl font-extrabold text-brand">{money(l.price)} {cur}</p>
                </div>
              ))}
            </div>
            {labels.length > 9 && <p className="mt-1 text-xs text-muted">… et {labels.length - 9} autres à l&apos;impression.</p>}
          </div>
        </>
      )}
    </div>
  );
}
