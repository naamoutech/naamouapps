"use client";
import { useState } from "react";
import PdfButton from "@/components/PdfButton";

// Tirage au sort et roue de cadeaux pour les événements.
const COLORS = ["#0a4aa3", "#f5b301", "#14532d", "#be123c", "#5b21b6", "#0f766e", "#b45309", "#111827"];
const polar = (cx: number, cy: number, r: number, a: number) => [cx + r * Math.cos(a), cy + r * Math.sin(a)];

export default function Lottery() {
  const [raw, setRaw] = useState("");
  const [nb, setNb] = useState(1);
  const [winners, setWinners] = useState<string[]>([]);
  const [rot, setRot] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const names = raw.split("\n").map((x) => x.trim()).filter(Boolean);
  const canWheel = names.length >= 2 && names.length <= 16;

  const drawList = () => {
    if (names.length === 0) return;
    const pool = [...names]; const out: string[] = [];
    for (let i = 0; i < Math.min(nb, pool.length); i++) { const j = Math.floor(Math.random() * pool.length); out.push(pool.splice(j, 1)[0]); }
    setWinners(out);
  };
  const spin = () => {
    if (!canWheel || spinning) return;
    const i = Math.floor(Math.random() * names.length); const seg = 360 / names.length;
    const target = 360 * 6 + (360 - (i + 0.5) * seg); // tours + position pour amener le segment en haut
    setSpinning(true); setWinners([]); setRot((r) => r - (r % 360) + target);
    setTimeout(() => { setSpinning(false); setWinners([names[i]]); }, 4200);
  };

  const R = 150, C = 160;
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="space-y-3">
        <label className="block"><span className="label">Participants (un nom par ligne)</span><textarea className="field h-48" value={raw} onChange={(e) => setRaw(e.target.value)} placeholder={"Mariama\nAmadou\nFatou\nIbrahima"} /></label>
        <p className="text-sm text-muted">{names.length} participant(s).</p>
        <div className="flex items-end gap-3">
          <label className="block"><span className="label">Nombre de gagnants</span><input className="field w-24" type="number" min={1} max={Math.max(1, names.length)} value={nb} onChange={(e) => setNb(Math.max(1, Number(e.target.value)))} /></label>
          <button className="btn" disabled={!names.length} onClick={drawList}>🎲 Tirer au sort</button>
        </div>
      </div>
      <div className="flex flex-col items-center">
        {canWheel ? (
          <div className="relative">
            <div style={{ position: "absolute", top: -6, left: "50%", transform: "translateX(-50%)", zIndex: 2, fontSize: 28, color: "#be123c" }}>▼</div>
            <svg viewBox="0 0 320 320" width="300" height="300">
              <g style={{ transform: `rotate(${rot}deg)`, transformOrigin: "160px 160px", transition: spinning ? "transform 4s cubic-bezier(0.17,0.67,0.12,0.99)" : "none" }}>
                {names.map((n, i) => {
                  const seg = (2 * Math.PI) / names.length; const a0 = -Math.PI / 2 + i * seg, a1 = a0 + seg;
                  const [x0, y0] = polar(C, C, R, a0), [x1, y1] = polar(C, C, R, a1);
                  const [tx, ty] = polar(C, C, R * 0.62, a0 + seg / 2); const deg = ((a0 + seg / 2) * 180) / Math.PI;
                  return (
                    <g key={i}>
                      <path d={`M${C},${C} L${x0},${y0} A${R},${R} 0 0 1 ${x1},${y1} Z`} fill={COLORS[i % COLORS.length]} stroke="#fff" strokeWidth={1.5} />
                      <text x={tx} y={ty} fill="#fff" fontSize={names.length > 10 ? 9 : 12} fontWeight={700} textAnchor="middle" dominantBaseline="middle" transform={`rotate(${deg} ${tx} ${ty})`}>{n.slice(0, 14)}</text>
                    </g>
                  );
                })}
                <circle cx={C} cy={C} r={14} fill="#fff" stroke="#d6d3d1" />
              </g>
            </svg>
            <button className="btn mt-3 w-full" disabled={spinning} onClick={spin}>{spinning ? "La roue tourne…" : "🎡 Tourner la roue"}</button>
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-line p-6 text-center text-sm text-muted">La roue s&apos;affiche avec 2 à 16 participants. Au-delà, utilisez « Tirer au sort ».</div>
        )}
        {winners.length > 0 && (
          <div className="mt-5 w-full rounded-2xl border-2 border-accent bg-amber-50 p-5 text-center">
            <p className="text-sm font-semibold uppercase tracking-wide text-amber-700">🎉 {winners.length > 1 ? "Gagnants" : "Gagnant"}</p>
            {winners.map((w) => <p key={w} className="mt-1 text-2xl font-extrabold text-ink">{w}</p>)}
            <div className="mt-3"><PdfButton ghost label="⬇ Procès-verbal en PDF" data={() => winners.length ? ({
              title: "Tirage au sort — procès-verbal", subtitle: new Date().toLocaleString("fr-FR"),
              sections: [
                { heading: `Participants (${names.length})`, lines: [names.join(", ")] },
                { heading: winners.length > 1 ? "Gagnants" : "Gagnant", lines: winners },
              ], filename: "tirage-au-sort",
            }) : null} /></div>
          </div>
        )}
      </div>
    </div>
  );
}
