"use client";
import { useEffect, useRef, useState } from "react";
import { load, save } from "@/lib/storage";
import PdfButton from "@/components/PdfButton";

// Tableau de réunion / projet : colonnes + cartes à déplacer (kanban), hors-ligne.
interface Card { id: string; text: string }
interface Col { id: string; title: string; cards: Card[] }
const uid = () => Math.random().toString(36).slice(2, 9);
const DEF: Col[] = [
  { id: uid(), title: "À faire", cards: [] },
  { id: uid(), title: "En cours", cards: [] },
  { id: uid(), title: "Terminé", cards: [] },
];

export default function Board() {
  const [cols, setCols] = useState<Col[]>(DEF);
  const drag = useRef<{ card: string; from: string } | null>(null);
  useEffect(() => { const s = load<Col[]>("tableau-reunion", []); if (s.length) setCols(s); }, []);
  const persist = (c: Col[]) => { setCols(c); save("tableau-reunion", c); };

  const addCard = (colId: string) => persist(cols.map((c) => c.id === colId ? { ...c, cards: [...c.cards, { id: uid(), text: "" }] } : c));
  const editCard = (colId: string, cardId: string, text: string) => persist(cols.map((c) => c.id === colId ? { ...c, cards: c.cards.map((k) => k.id === cardId ? { ...k, text } : k) } : c));
  const delCard = (colId: string, cardId: string) => persist(cols.map((c) => c.id === colId ? { ...c, cards: c.cards.filter((k) => k.id !== cardId) } : c));
  const move = (cardId: string, from: string, to: string) => {
    if (from === to) return;
    let moved: Card | undefined;
    const stripped = cols.map((c) => c.id === from ? { ...c, cards: c.cards.filter((k) => { if (k.id === cardId) { moved = k; return false; } return true; }) } : c);
    if (!moved) return;
    persist(stripped.map((c) => c.id === to ? { ...c, cards: [...c.cards, moved!] } : c));
  };
  const shift = (colId: string, cardId: string, dir: -1 | 1) => { const i = cols.findIndex((c) => c.id === colId); const j = i + dir; if (j < 0 || j >= cols.length) return; move(cardId, colId, cols[j].id); };
  const addCol = () => persist([...cols, { id: uid(), title: "Nouvelle colonne", cards: [] }]);
  const renameCol = (colId: string, title: string) => persist(cols.map((c) => c.id === colId ? { ...c, title } : c));
  const delCol = (colId: string) => { if (!confirm("Supprimer cette colonne et ses cartes ?")) return; persist(cols.filter((c) => c.id !== colId)); };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <button className="btn" onClick={addCol}>+ Colonne</button>
        <PdfButton ghost data={() => cols.some((c) => c.cards.length) ? ({
          title: "Tableau", subtitle: new Date().toLocaleDateString("fr-FR"),
          sections: cols.map((c) => ({ heading: `${c.title} (${c.cards.length})`, lines: c.cards.length ? c.cards.map((k) => "• " + (k.text || "—")) : ["(vide)"] })),
          filename: "tableau",
        }) : null} />
        <span className="text-xs text-muted">Déplacez une carte par glisser-déposer, ou avec les flèches ◀ ▶. Tout reste dans votre appareil.</span>
      </div>
      <div className="flex gap-3 overflow-x-auto pb-2">
        {cols.map((col, ci) => (
          <div key={col.id} onDragOver={(e) => e.preventDefault()} onDrop={() => { if (drag.current) { move(drag.current.card, drag.current.from, col.id); drag.current = null; } }}
            className="flex w-72 shrink-0 flex-col rounded-xl border border-line bg-paper p-2">
            <div className="mb-2 flex items-center gap-1">
              <input className="w-full rounded-md bg-transparent px-1 py-1 text-sm font-semibold outline-none focus:bg-white" value={col.title} onChange={(e) => renameCol(col.id, e.target.value)} />
              <span className="rounded-full bg-line px-2 text-xs text-muted">{col.cards.length}</span>
              <button className="px-1 text-muted hover:text-red-600" onClick={() => delCol(col.id)} aria-label="Supprimer la colonne">✕</button>
            </div>
            <div className="flex flex-1 flex-col gap-2">
              {col.cards.map((card) => (
                <div key={card.id} draggable onDragStart={() => { drag.current = { card: card.id, from: col.id }; }}
                  className="rounded-lg border border-line bg-white p-2 shadow-sm">
                  <textarea className="w-full resize-none bg-transparent text-sm outline-none" rows={2} value={card.text} placeholder="Écrire…" onChange={(e) => editCard(col.id, card.id, e.target.value)} />
                  <div className="mt-1 flex items-center justify-between text-muted">
                    <div className="flex gap-1">
                      <button disabled={ci === 0} onClick={() => shift(col.id, card.id, -1)} className="px-1 disabled:opacity-30" aria-label="Déplacer à gauche">◀</button>
                      <button disabled={ci === cols.length - 1} onClick={() => shift(col.id, card.id, 1)} className="px-1 disabled:opacity-30" aria-label="Déplacer à droite">▶</button>
                    </div>
                    <button onClick={() => delCard(col.id, card.id)} className="px-1 text-xs hover:text-red-600">Supprimer</button>
                  </div>
                </div>
              ))}
            </div>
            <button className="mt-2 rounded-lg border border-dashed border-line py-2 text-sm text-muted hover:bg-white" onClick={() => addCard(col.id)}>+ Carte</button>
          </div>
        ))}
      </div>
    </div>
  );
}
