import type { Shape } from "./GeoView";

type XY = [number, number];

// ——— DXF (plans de DAO / topographie) ———
export async function parseDxf(text: string): Promise<{ shapes: Shape[]; unit: string }> {
  const DxfParser = (await import("dxf-parser")).default;
  const dxf = new DxfParser().parseSync(text);
  const shapes: Shape[] = [];
  const blocks = dxf.blocks || {};
  const units: Record<number, string> = { 1: "po", 2: "pi", 4: "mm", 5: "cm", 6: "m", 7: "km" };
  const unit = units[dxf.header?.$INSUNITS] || "";

  const walk = (ents: any[], tx = 0, ty = 0, sx = 1, sy = 1, rot = 0, depth = 0) => {
    const cos = Math.cos((rot * Math.PI) / 180), sin = Math.sin((rot * Math.PI) / 180);
    const T = (x: number, y: number): XY => [tx + (x * sx) * cos - (y * sy) * sin, ty + (x * sx) * sin + (y * sy) * cos];
    for (const e of ents || []) {
      const layer = e.layer || "0";
      switch (e.type) {
        case "LINE": shapes.push({ t: "line", layer, pts: e.vertices.map((v: any) => T(v.x, v.y)) }); break;
        case "LWPOLYLINE": case "POLYLINE":
          if (e.vertices?.length) shapes.push({ t: "line", layer, pts: e.vertices.map((v: any) => T(v.x, v.y)), closed: !!e.shape || !!e.closed }); break;
        case "CIRCLE": shapes.push({ t: "circle", layer, c: T(e.center.x, e.center.y), r: e.radius * Math.abs(sx) }); break;
        case "ARC": shapes.push({ t: "arc", layer, c: T(e.center.x, e.center.y), r: e.radius * Math.abs(sx), a0: (e.startAngle * 180) / Math.PI + rot, a1: (e.endAngle * 180) / Math.PI + rot }); break;
        case "POINT": shapes.push({ t: "point", layer, p: T(e.position.x, e.position.y) }); break;
        case "TEXT": case "MTEXT": {
          const p = e.startPoint || e.position;
          if (p) shapes.push({ t: "text", layer, p: T(p.x, p.y), text: String(e.text || "").replace(/\\P/g, " ").replace(/\{|\}|\\[A-Za-z][^;]*;/g, ""), h: (e.textHeight || e.height || 1) * Math.abs(sy) });
          break;
        }
        case "INSERT": {
          const blk = blocks[e.name];
          if (blk && depth < 6) {
            const p = T(e.position.x, e.position.y);
            walk(blk.entities, p[0], p[1], sx * (e.xScale || 1), sy * (e.yScale || 1), rot + (e.rotation || 0), depth + 1);
          }
          break;
        }
      }
    }
  };
  walk(dxf.entities);
  return { shapes, unit };
}

// ——— GeoJSON ———
export function fromGeoJSON(gj: any, layerFrom = "Calque"): Shape[] {
  const out: Shape[] = [];
  const feats = gj.type === "FeatureCollection" ? gj.features : gj.type === "Feature" ? [gj] : [{ type: "Feature", geometry: gj, properties: {} }];
  for (const f of feats) {
    const g = f.geometry; if (!g) continue;
    const props = f.properties || {};
    const label = props.name || props.Name || props.NOM || props.nom || "";
    const layer = props.layer || props.Layer || layerFrom;
    const ll = (c: number[]): XY => [c[0], c[1]];
    const geom = (g: any) => {
      switch (g.type) {
        case "Point": out.push({ t: "point", layer, p: ll(g.coordinates), label }); break;
        case "MultiPoint": g.coordinates.forEach((c: number[]) => out.push({ t: "point", layer, p: ll(c), label })); break;
        case "LineString": out.push({ t: "line", layer, pts: g.coordinates.map(ll) }); break;
        case "MultiLineString": g.coordinates.forEach((l: number[][]) => out.push({ t: "line", layer, pts: l.map(ll) })); break;
        case "Polygon": g.coordinates.forEach((r: number[][]) => out.push({ t: "line", layer, pts: r.map(ll), closed: true })); break;
        case "MultiPolygon": g.coordinates.forEach((p: number[][][]) => p.forEach((r) => out.push({ t: "line", layer, pts: r.map(ll), closed: true }))); break;
        case "GeometryCollection": g.geometries.forEach(geom); break;
      }
    };
    geom(g);
  }
  return out;
}

// ——— KML ———
export function parseKml(text: string): Shape[] {
  const doc = new DOMParser().parseFromString(text, "text/xml");
  const out: Shape[] = [];
  const coords = (s: string): XY[] => s.trim().split(/\s+/).map((t) => t.split(",").map(Number)).filter((c) => c.length >= 2 && !isNaN(c[0])).map((c) => [c[0], c[1]]);
  doc.querySelectorAll("Placemark").forEach((pm) => {
    const name = pm.querySelector("name")?.textContent?.trim() || "";
    const folder = pm.closest("Folder")?.querySelector(":scope > name")?.textContent?.trim() || "KML";
    pm.querySelectorAll("Point coordinates").forEach((c) => { const p = coords(c.textContent || "")[0]; if (p) out.push({ t: "point", layer: folder, p, label: name }); });
    pm.querySelectorAll("LineString coordinates").forEach((c) => out.push({ t: "line", layer: folder, pts: coords(c.textContent || "") }));
    pm.querySelectorAll("Polygon coordinates").forEach((c) => out.push({ t: "line", layer: folder, pts: coords(c.textContent || ""), closed: true }));
  });
  return out;
}

// ——— GPX ———
export function parseGpx(text: string): Shape[] {
  const doc = new DOMParser().parseFromString(text, "text/xml");
  const out: Shape[] = [];
  const pt = (e: Element): XY => [Number(e.getAttribute("lon")), Number(e.getAttribute("lat"))];
  doc.querySelectorAll("wpt").forEach((w) => out.push({ t: "point", layer: "Points", p: pt(w), label: w.querySelector("name")?.textContent || "" }));
  doc.querySelectorAll("trk").forEach((trk) => trk.querySelectorAll("trkseg").forEach((seg) => out.push({ t: "line", layer: trk.querySelector("name")?.textContent || "Traces", pts: Array.from(seg.querySelectorAll("trkpt")).map(pt) })));
  doc.querySelectorAll("rte").forEach((r) => out.push({ t: "line", layer: "Itinéraires", pts: Array.from(r.querySelectorAll("rtept")).map(pt) }));
  return out;
}

// ——— Shapefile (zip contenant .shp, .dbf, .prj) ———
export async function parseShpZip(buf: ArrayBuffer): Promise<Shape[]> {
  const shp = (await import("shpjs")).default;
  const gj = await shp(buf);
  const list = Array.isArray(gj) ? gj : [gj];
  return list.flatMap((g: any) => fromGeoJSON(g, g.fileName || "Shapefile"));
}

// Les coordonnées ressemblent-elles à des degrés (longitude/latitude) ?
export const looksGeographic = (shapes: Shape[]) => shapes.slice(0, 200).every((s) => {
  const ps: XY[] = s.t === "line" ? s.pts : s.t === "point" || s.t === "text" ? [s.p] : [s.c];
  return ps.every(([x, y]) => Math.abs(x) <= 180 && Math.abs(y) <= 90);
});
