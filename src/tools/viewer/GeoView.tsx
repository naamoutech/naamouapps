"use client";
import { useMemo, useRef, useState } from "react";

export type Shape =
  | { t: "line"; layer: string; pts: [number, number][]; closed?: boolean; color?: string }
  | { t: "circle"; layer: string; c: [number, number]; r: number; color?: string }
  | { t: "arc"; layer: string; c: [number, number]; r: number; a0: number; a1: number; color?: string }
  | { t: "text"; layer: string; p: [number, number]; text: string; h: number; color?: string }
  | { t: "point"; layer: string; p: [number, number]; label?: string; color?: string };

const PALETTE = ["#0f766e", "#1d4ed8", "#b45309", "#7c3aed", "#be123c", "#15803d", "#0e7490", "#a21caf", "#4d7c0f", "#c2410c"];

function bounds(shapes: Shape[]) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  const add = (x: number, y: number) => { if (!isFinite(x) || !isFinite(y)) return; x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); };
  for (const s of shapes) {
    if (s.t === "line") s.pts.forEach(([x, y]) => add(x, y));
    else if (s.t === "circle" || s.t === "arc") { add(s.c[0] - s.r, s.c[1] - s.r); add(s.c[0] + s.r, s.c[1] + s.r); }
    else add(s.p[0], s.p[1]);
  }
  if (!isFinite(x0)) return { x0: 0, y0: 0, w: 1, h: 1 };
  const w = Math.max(x1 - x0, 1e-9), h = Math.max(y1 - y0, 1e-9);
  return { x0, y0, w, h };
}

export default function GeoView({ shapes, unit, geographic }: { shapes: Shape[]; unit: string; geographic?: boolean }) {
  const layers = useMemo(() => [...new Set(shapes.map((s) => s.layer))], [shapes]);
  const color = (l: string) => PALETTE[layers.indexOf(l) % PALETTE.length];
  const [hidden, setHidden] = useState<string[]>([]);
  const b = useMemo(() => bounds(shapes), [shapes]);
  // Pour les coordonnées géographiques, on corrige l'écrasement des longitudes
  const kx = geographic ? Math.cos(((b.y0 + b.h / 2) * Math.PI) / 180) : 1;
  const P = (x: number, y: number): [number, number] => [(x - b.x0) * kx, b.h - (y - b.y0)];
  const W = b.w * kx, H = b.h, pad = Math.max(W, H) * 0.04;
  const home = { x: -pad, y: -pad, w: W + 2 * pad, h: H + 2 * pad };
  const [vb, setVb] = useState(home);
  const [cursor, setCursor] = useState<string>("");
  const svg = useRef<SVGSVGElement>(null);
  const drag = useRef<{ x: number; y: number; vb: typeof vb } | null>(null);
  const sw = vb.w / 900;

  const toWorld = (cx: number, cy: number) => {
    const r = svg.current!.getBoundingClientRect();
    const s = Math.max(vb.w / r.width, vb.h / r.height);
    const ox = vb.x + (vb.w - r.width * s) / 2, oy = vb.y + (vb.h - r.height * s) / 2;
    return [ox + (cx - r.left) * s, oy + (cy - r.top) * s];
  };
  const zoom = (f: number, cx?: number, cy?: number) => {
    const r = svg.current!.getBoundingClientRect();
    const [wx, wy] = toWorld(cx ?? r.left + r.width / 2, cy ?? r.top + r.height / 2);
    setVb({ x: wx - (wx - vb.x) * f, y: wy - (wy - vb.y) * f, w: vb.w * f, h: vb.h * f });
  };

  const visible = shapes.filter((s) => !hidden.includes(s.layer));
  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_220px]">
      <div className="relative overflow-hidden rounded-xl border border-line bg-white">
        <svg ref={svg} viewBox={`${vb.x} ${vb.y} ${vb.w} ${vb.h}`} className="h-[560px] w-full cursor-grab touch-none active:cursor-grabbing"
          onWheel={(e) => zoom(e.deltaY > 0 ? 1.2 : 1 / 1.2, e.clientX, e.clientY)}
          onPointerDown={(e) => { (e.target as Element).setPointerCapture?.(e.pointerId); drag.current = { x: e.clientX, y: e.clientY, vb }; }}
          onPointerUp={() => (drag.current = null)}
          onPointerMove={(e) => {
            const [wx, wy] = toWorld(e.clientX, e.clientY);
            const X = wx / kx + b.x0, Y = b.h - wy + b.y0;
            setCursor(geographic ? `Lat ${Y.toFixed(6)}  Lon ${X.toFixed(6)}` : `X ${X.toFixed(3)}  Y ${Y.toFixed(3)} ${unit}`);
            if (drag.current) {
              const r = svg.current!.getBoundingClientRect(), s = Math.max(drag.current.vb.w / r.width, drag.current.vb.h / r.height);
              setVb({ ...drag.current.vb, x: drag.current.vb.x - (e.clientX - drag.current.x) * s, y: drag.current.vb.y - (e.clientY - drag.current.y) * s });
            }
          }}>
          {visible.map((s, i) => {
            const c = s.color || color(s.layer);
            if (s.t === "line") {
              const d = s.pts.map(([x, y], j) => `${j ? "L" : "M"}${P(x, y).join(" ")}`).join("") + (s.closed ? "Z" : "");
              return <path key={i} d={d} fill={s.closed && geographic ? c + "22" : "none"} stroke={c} strokeWidth={1.6} vectorEffect="non-scaling-stroke" />;
            }
            if (s.t === "circle") { const [x, y] = P(...s.c); return <circle key={i} cx={x} cy={y} r={s.r * kx} fill="none" stroke={c} strokeWidth={1.4} vectorEffect="non-scaling-stroke" />; }
            if (s.t === "arc") {
              const pt = (a: number) => P(s.c[0] + s.r * Math.cos((a * Math.PI) / 180), s.c[1] + s.r * Math.sin((a * Math.PI) / 180));
              let sweep = s.a1 - s.a0; if (sweep < 0) sweep += 360;
              const [ax, ay] = pt(s.a0), [bx, by] = pt(s.a1);
              return <path key={i} d={`M${ax} ${ay}A${s.r} ${s.r} 0 ${sweep > 180 ? 1 : 0} 1 ${bx} ${by}`} fill="none" stroke={c} strokeWidth={1.4} vectorEffect="non-scaling-stroke" />;
            }
            if (s.t === "text") { const [x, y] = P(...s.p); return <text key={i} x={x} y={y} fontSize={Math.max(s.h, sw * 8)} fill={c}>{s.text}</text>; }
            const [x, y] = P(...s.p);
            return <g key={i}><circle cx={x} cy={y} r={sw * 3.5} fill={c} />{s.label && <text x={x + sw * 6} y={y - sw * 4} fontSize={sw * 11} fill="#1c1917">{s.label}</text>}</g>;
          })}
        </svg>
        <div className="absolute right-3 top-3 flex flex-col gap-1">
          <button className="btn-ghost h-9 w-9 p-0" onClick={() => zoom(1 / 1.5)} aria-label="Zoomer">+</button>
          <button className="btn-ghost h-9 w-9 p-0" onClick={() => zoom(1.5)} aria-label="Dézoomer">−</button>
          <button className="btn-ghost h-9 w-9 p-0 text-xs" onClick={() => setVb(home)} aria-label="Tout voir">⤢</button>
        </div>
        <div className="absolute bottom-0 left-0 right-0 bg-white/90 px-3 py-1.5 font-mono text-xs text-muted">{cursor || "Molette : zoom · glisser : déplacer"}</div>
      </div>
      <div className="space-y-3 text-sm">
        <div className="rounded-lg border border-line p-3">
          <p className="font-semibold">Infos</p>
          <p className="text-muted">{shapes.length} élément(s)</p>
          <p className="text-muted">Emprise : {geographic ? `${b.h.toFixed(5)}° × ${b.w.toFixed(5)}°` : `${b.w.toFixed(2)} × ${b.h.toFixed(2)} ${unit}`}</p>
        </div>
        <div className="rounded-lg border border-line p-3">
          <p className="mb-2 font-semibold">Calques ({layers.length})</p>
          <div className="max-h-80 space-y-1 overflow-auto">
            {layers.map((l) => (
              <label key={l} className="flex items-center gap-2">
                <input type="checkbox" checked={!hidden.includes(l)} onChange={() => setHidden(hidden.includes(l) ? hidden.filter((x) => x !== l) : [...hidden, l])} />
                <span className="h-3 w-3 rounded-sm" style={{ background: color(l) }} /><span className="truncate">{l}</span>
              </label>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
