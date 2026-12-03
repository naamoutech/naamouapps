"use client";
import { useMemo, useState } from "react";
import { money } from "@/lib/format";

type Dim = "longueur" | "poids" | "volume" | "surface" | "température" | "vitesse";
interface U { name: string; dim: Dim; f: number; alias: string[] }

// f = valeur de l'unité dans l'unité de base de sa catégorie (m, kg, L, m², km/h)
const UNITS: U[] = [
  { name: "millimètre", dim: "longueur", f: 0.001, alias: ["mm", "millimetre", "millimetres", "millimètres"] },
  { name: "centimètre", dim: "longueur", f: 0.01, alias: ["cm", "centimetre", "centimetres", "centimètres"] },
  { name: "mètre", dim: "longueur", f: 1, alias: ["m", "metre", "metres", "mètres"] },
  { name: "kilomètre", dim: "longueur", f: 1000, alias: ["km", "kilometre", "kilometres", "kilomètres"] },
  { name: "pouce", dim: "longueur", f: 0.0254, alias: ["in", "pouces", "inch", '"'] },
  { name: "pied", dim: "longueur", f: 0.3048, alias: ["ft", "pieds", "feet"] },
  { name: "yard", dim: "longueur", f: 0.9144, alias: ["yd", "yards"] },
  { name: "mile", dim: "longueur", f: 1609.344, alias: ["mi", "miles"] },
  { name: "gramme", dim: "poids", f: 0.001, alias: ["g", "grammes", "gr"] },
  { name: "kilogramme", dim: "poids", f: 1, alias: ["kg", "kilo", "kilos", "kilogrammes"] },
  { name: "tonne", dim: "poids", f: 1000, alias: ["t", "tonnes"] },
  { name: "livre", dim: "poids", f: 0.45359237, alias: ["lb", "lbs", "livres"] },
  { name: "once", dim: "poids", f: 0.028349523, alias: ["oz", "onces"] },
  { name: "millilitre", dim: "volume", f: 0.001, alias: ["ml", "millilitres"] },
  { name: "centilitre", dim: "volume", f: 0.01, alias: ["cl", "centilitres"] },
  { name: "litre", dim: "volume", f: 1, alias: ["l", "litres"] },
  { name: "mètre cube", dim: "volume", f: 1000, alias: ["m3", "m³", "cbm", "metre cube", "metres cubes", "mètres cubes"] },
  { name: "gallon US", dim: "volume", f: 3.785411784, alias: ["gal", "gallon", "gallons"] },
  { name: "mètre carré", dim: "surface", f: 1, alias: ["m2", "m²", "metre carre", "metres carres", "mètres carrés"] },
  { name: "are", dim: "surface", f: 100, alias: ["a", "ares"] },
  { name: "hectare", dim: "surface", f: 10000, alias: ["ha", "hectares"] },
  { name: "kilomètre carré", dim: "surface", f: 1_000_000, alias: ["km2", "km²"] },
  { name: "pied carré", dim: "surface", f: 0.09290304, alias: ["ft2", "sqft", "pieds carres", "pieds carrés"] },
  { name: "acre", dim: "surface", f: 4046.8564224, alias: ["acres"] },
  { name: "km/h", dim: "vitesse", f: 1, alias: ["kmh", "km/h"] },
  { name: "m/s", dim: "vitesse", f: 3.6, alias: ["ms", "m/s"] },
  { name: "mph", dim: "vitesse", f: 1.609344, alias: ["mph", "miles/h"] },
  { name: "nœud", dim: "vitesse", f: 1.852, alias: ["kn", "noeud", "noeuds", "nœuds"] },
  { name: "degré Celsius", dim: "température", f: 1, alias: ["c", "°c", "celsius"] },
  { name: "degré Fahrenheit", dim: "température", f: 1, alias: ["f", "°f", "fahrenheit"] },
  { name: "kelvin", dim: "température", f: 1, alias: ["k", "kelvin"] },
];

const norm = (s: string) => s.toLowerCase().trim().replace(/\s+/g, " ");
const find = (s: string) => {
  const k = norm(s);
  return UNITS.find((u) => norm(u.name) === k || u.alias.some((a) => norm(a) === k));
};

const toC = (v: number, u: U) => (u.name.includes("Fahrenheit") ? (v - 32) * 5 / 9 : u.name === "kelvin" ? v - 273.15 : v);
const fromC = (c: number, u: U) => (u.name.includes("Fahrenheit") ? c * 9 / 5 + 32 : u.name === "kelvin" ? c + 273.15 : c);

function convert(v: number, a: U, b: U) {
  if (a.dim === "température") return fromC(toC(v, a), b);
  return (v * a.f) / b.f;
}

function parse(q: string) {
  const m = norm(q).replace(",", ".").match(/^(-?\d+(?:\.\d+)?)\s*([^\d]+?)(?:\s+(?:en|vers|=|to|in)\s+(.+))?$/);
  if (!m) return null;
  const from = find(m[2]);
  if (!from) return null;
  const to = m[3] ? find(m[3]) : undefined;
  return { v: parseFloat(m[1]), from, to: to && to.dim === from.dim ? to : undefined };
}

const fmt = (x: number) => (Math.abs(x) >= 0.01 || x === 0 ? money(x, 4) : x.toPrecision(3));

export default function Units() {
  const [q, setQ] = useState("");
  const p = useMemo(() => parse(q), [q]);
  const examples = ["5 km en miles", "20 pieds", "1 cbm en litres", "2 hectares en m2", "100 °f en c", "60 kg en livres"];

  return (
    <div className="space-y-6">
      <input className="field py-4 text-2xl" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ex. : 5 km en miles" autoFocus aria-label="Conversion" />
      {!q && (
        <div className="flex flex-wrap gap-2">
          {examples.map((e) => <button key={e} onClick={() => setQ(e)} className="rounded-full border border-line bg-white px-3 py-1 text-sm hover:border-brand">{e}</button>)}
        </div>
      )}
      {q && !p && <p className="text-muted">Écrivez un nombre puis une unité, par exemple « 12 kg » ou « 3 pouces en cm ».</p>}
      {p && p.to && (
        <div className="rounded-xl bg-brand-soft p-6">
          <p className="text-sm text-muted">{fmt(p.v)} {p.from.name}{p.v > 1 && !p.from.name.includes("/") ? "s" : ""} =</p>
          <p className="text-4xl font-bold text-brand-dark">{fmt(convert(p.v, p.from, p.to))} {p.to.name}</p>
        </div>
      )}
      {p && (
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {UNITS.filter((u) => u.dim === p.from.dim && u !== p.from && u !== p.to).map((u) => (
            <div key={u.name} className="flex justify-between rounded-lg border border-line bg-white px-4 py-3">
              <span className="text-muted">{u.name}</span><span className="font-semibold">{fmt(convert(p.v, p.from, u))}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
