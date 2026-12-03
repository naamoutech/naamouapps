"use client";
import { useState } from "react";
import { money } from "@/lib/format";

export default function WordCount() {
  const [t, setT] = useState("");
  const words = t.trim() ? t.trim().split(/\s+/).length : 0;
  const stats = [
    ["Mots", words],
    ["Caractères", t.length],
    ["Sans espaces", t.replace(/\s/g, "").length],
    ["Phrases", t.trim() ? (t.match(/[^.!?]+[.!?]+|[^.!?]+$/g) || []).filter((s) => s.trim()).length : 0],
    ["Paragraphes", t.trim() ? t.split(/\n\s*\n/).filter((p) => p.trim()).length : 0],
    ["Lecture (min)", Math.max(words ? 1 : 0, Math.round(words / 200))],
  ];
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {stats.map(([l, v]) => (
          <div key={l} className="rounded-lg bg-brand-soft p-3 text-center">
            <p className="text-2xl font-bold">{money(v as number)}</p>
            <p className="text-xs text-muted">{l}</p>
          </div>
        ))}
      </div>
      <textarea className="field min-h-72" value={t} onChange={(e) => setT(e.target.value)} placeholder="Collez ou écrivez votre texte ici…" autoFocus />
    </div>
  );
}
