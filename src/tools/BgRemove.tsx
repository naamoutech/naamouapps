"use client";
import { useEffect, useRef, useState } from "react";
import { download } from "@/lib/format";

const MODEL_URL = "/models/detourage-v1.onnx";
const SIZE = 1024;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let sessionPromise: Promise<any> | null = null;

async function getSession(onProgress: (s: string) => void) {
  if (sessionPromise) return sessionPromise;
  sessionPromise = (async () => {
    const ort = await import(/* webpackIgnore: true */ "/ort/ort.wasm.min.mjs" as string);
    ort.env.wasm.wasmPaths = "/ort/";
    ort.env.wasm.numThreads = self.crossOriginIsolated ? Math.min(4, navigator.hardwareConcurrency || 1) : 1;
    // Le moteur est gardé dans l'appareil après le premier téléchargement
    let buf: ArrayBuffer | null = null;
    try {
      const cache = await caches.open("naamouapps-modeles");
      const hit = await cache.match(MODEL_URL);
      if (hit) buf = await hit.arrayBuffer();
      else {
        const res = await fetch(MODEL_URL);
        const total = Number(res.headers.get("content-length")) || 46e6;
        const reader = res.body!.getReader();
        const chunks: Uint8Array[] = []; let got = 0;
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          chunks.push(value); got += value.length;
          onProgress(`Téléchargement du moteur de détourage : ${Math.round((got / total) * 100)} % (une seule fois)`);
        }
        const all = new Uint8Array(got); let o = 0;
        for (const c of chunks) { all.set(c, o); o += c.length; }
        buf = all.buffer;
        cache.put(MODEL_URL, new Response(all.slice(0), { headers: { "content-type": "application/octet-stream" } })).catch(() => {});
      }
    } catch {
      buf = await (await fetch(MODEL_URL)).arrayBuffer();
    }
    onProgress("Préparation du moteur…");
    const session = await ort.InferenceSession.create(buf, { executionProviders: ["wasm"], graphOptimizationLevel: "all" });
    return { ort, session };
  })();
  sessionPromise.catch(() => { sessionPromise = null; });
  return sessionPromise;
}

type Bg = "transparent" | "white" | "black" | "color" | "image";

export default function BgRemove() {
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [name, setName] = useState("photo");
  const [mask, setMask] = useState<Float32Array | null>(null);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [bg, setBg] = useState<Bg>("transparent");
  const [color, setColor] = useState("#0a4aa3");
  const [bgImg, setBgImg] = useState<HTMLImageElement | null>(null);
  const [edge, setEdge] = useState(50);
  const [compare, setCompare] = useState(false);
  const out = useRef<HTMLCanvasElement>(null);

  const loadImage = (f?: File) => {
    if (!f) return;
    const u = URL.createObjectURL(f), im = new Image();
    im.onload = () => { setImg(im); setMask(null); setError(""); setName(f.name.replace(/\.[^.]+$/, "")); };
    im.src = u;
  };
  const loadBg = (f?: File) => { if (!f) return; const im = new Image(); im.onload = () => { setBgImg(im); setBg("image"); }; im.src = URL.createObjectURL(f); };

  const run = async () => {
    if (!img) return;
    setError(""); setBusy("Chargement…");
    try {
      const { ort, session } = await getSession(setBusy);
      setBusy("Détourage en cours… (10 à 40 secondes selon l'appareil)");
      await new Promise((r) => setTimeout(r, 30));
      const c = document.createElement("canvas"); c.width = SIZE; c.height = SIZE;
      const g = c.getContext("2d")!; g.drawImage(img, 0, 0, SIZE, SIZE);
      const px = g.getImageData(0, 0, SIZE, SIZE).data;
      const input = new Float32Array(3 * SIZE * SIZE);
      for (let i = 0; i < SIZE * SIZE; i++) {
        input[i] = px[i * 4] / 255 - 0.5;
        input[i + SIZE * SIZE] = px[i * 4 + 1] / 255 - 0.5;
        input[i + 2 * SIZE * SIZE] = px[i * 4 + 2] / 255 - 0.5;
      }
      const feeds = { [session.inputNames[0]]: new ort.Tensor("float32", input, [1, 3, SIZE, SIZE]) };
      const res = await session.run(feeds);
      const o = res[session.outputNames[0]].data as Float32Array;
      let mn = Infinity, mx = -Infinity;
      for (const v of o) { if (v < mn) mn = v; if (v > mx) mx = v; }
      const m = new Float32Array(o.length);
      for (let i = 0; i < o.length; i++) m[i] = (o[i] - mn) / (mx - mn || 1);
      setMask(m);
    } catch (e) {
      console.error(e);
      setError("Le détourage n'a pas pu se faire sur cet appareil. Essayez avec une image plus petite ou un navigateur récent (Chrome, Edge, Firefox).");
    } finally { setBusy(""); }
  };

  // Compose le résultat à la résolution d'origine
  useEffect(() => {
    if (!img || !mask || !out.current) return;
    const W = img.naturalWidth, H = img.naturalHeight;
    const mc = document.createElement("canvas"); mc.width = SIZE; mc.height = SIZE;
    const mg = mc.getContext("2d")!, md = mg.createImageData(SIZE, SIZE);
    // Netteté des bords : resserre ou adoucit la transition
    const k = edge / 100, lo = 0.08 + 0.32 * k, hi = 0.92 - 0.32 * k;
    for (let i = 0; i < mask.length; i++) {
      const a = Math.min(1, Math.max(0, (mask[i] - lo) / (hi - lo || 1)));
      md.data[i * 4 + 3] = a * 255;
    }
    mg.putImageData(md, 0, 0);
    const c = out.current; c.width = W; c.height = H;
    const g = c.getContext("2d")!;
    g.clearRect(0, 0, W, H);
    g.drawImage(img, 0, 0);
    g.globalCompositeOperation = "destination-in";
    g.imageSmoothingQuality = "high";
    g.drawImage(mc, 0, 0, W, H);
    g.globalCompositeOperation = "destination-over";
    if (bg === "white" || bg === "black" || bg === "color") { g.fillStyle = bg === "color" ? color : bg; g.fillRect(0, 0, W, H); }
    if (bg === "image" && bgImg) {
      const s = Math.max(W / bgImg.naturalWidth, H / bgImg.naturalHeight);
      g.drawImage(bgImg, (W - bgImg.naturalWidth * s) / 2, (H - bgImg.naturalHeight * s) / 2, bgImg.naturalWidth * s, bgImg.naturalHeight * s);
    }
    g.globalCompositeOperation = "source-over";
  }, [img, mask, bg, color, bgImg, edge]);

  const save = (type: "png" | "jpg") => {
    out.current?.toBlob((b) => b && download(b, `${name}-detoure.${type}`), type === "png" ? "image/png" : "image/jpeg", 0.95);
  };

  return (
    <div className="space-y-5">
      <label className="flex cursor-pointer flex-col items-center rounded-xl border-2 border-dashed border-line bg-paper px-6 py-6 text-center hover:border-brand">
        <span className="text-3xl">🖼️</span>
        <span className="mt-1 font-semibold">{img ? `${name} — ${img.naturalWidth} × ${img.naturalHeight} px` : "Choisir une photo"}</span>
        <span className="text-sm text-muted">Personne, produit, animal, objet… JPG, PNG ou WEBP</span>
        <input type="file" accept="image/*" className="hidden" onChange={(e) => loadImage(e.target.files?.[0])} />
      </label>

      {img && !mask && (
        <div className="space-y-3 text-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={img.src} alt="" className="mx-auto max-h-96 rounded-lg border border-line" />
          <button className="btn" onClick={run} disabled={!!busy}>{busy || "Retirer l'arrière-plan"}</button>
          <p className="text-xs text-muted">Le premier détourage télécharge le moteur (environ 46 Mo, une seule fois). Ensuite, tout se fait dans votre appareil, même hors connexion.</p>
        </div>
      )}
      {error && <p className="rounded-lg bg-red-50 p-3 text-red-700">{error}</p>}

      <div className={mask ? "grid gap-6 lg:grid-cols-[1fr_300px]" : "hidden"}>
        <div className="relative overflow-hidden rounded-xl border border-line" style={{ background: "repeating-conic-gradient(#e7e5e4 0 25%, #fff 0 50%) 0 0 / 22px 22px" }}>
          <canvas ref={out} className={`mx-auto block max-h-[70vh] max-w-full ${compare ? "hidden" : ""}`} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {compare && img && <img src={img.src} alt="" className="mx-auto block max-h-[70vh] max-w-full" />}
          <button className="btn-ghost absolute left-3 top-3 text-sm" onPointerDown={() => setCompare(true)} onPointerUp={() => setCompare(false)} onPointerLeave={() => setCompare(false)}>👁️ Maintenir pour voir l&apos;original</button>
        </div>
        <div className="space-y-4">
          <div>
            <p className="label">Arrière-plan</p>
            <div className="grid grid-cols-3 gap-2 text-sm">
              {([["transparent", "Transparent"], ["white", "Blanc"], ["black", "Noir"]] as const).map(([k, l]) => (
                <button key={k} onClick={() => setBg(k)} className={`rounded-lg border px-2 py-2 ${bg === k ? "border-brand bg-brand-soft" : "border-line bg-white"}`}>{l}</button>
              ))}
              <label className={`flex cursor-pointer items-center justify-center gap-1 rounded-lg border px-2 py-2 ${bg === "color" ? "border-brand bg-brand-soft" : "border-line bg-white"}`}>
                <input type="color" value={color} onChange={(e) => { setColor(e.target.value); setBg("color"); }} className="h-5 w-6" /> Couleur
              </label>
              <label className={`col-span-2 cursor-pointer rounded-lg border px-2 py-2 text-center ${bg === "image" ? "border-brand bg-brand-soft" : "border-line bg-white"}`}>
                Image de fond…<input type="file" accept="image/*" className="hidden" onChange={(e) => loadBg(e.target.files?.[0])} />
              </label>
            </div>
          </div>
          <label className="block"><span className="label">Bords : {edge < 35 ? "doux" : edge > 65 ? "nets" : "équilibrés"}</span>
            <input type="range" min={0} max={100} value={edge} onChange={(e) => setEdge(+e.target.value)} className="w-full accent-[#0a4aa3]" /></label>
          <div className="space-y-2">
            <button className="btn w-full" onClick={() => save("png")}>Télécharger en PNG (HD)</button>
            {bg !== "transparent" && <button className="btn-ghost w-full" onClick={() => save("jpg")}>Télécharger en JPG</button>}
            <button className="btn-ghost w-full text-sm" onClick={() => { setMask(null); setImg(null); }}>Nouvelle photo</button>
          </div>
          <p className="text-xs text-muted">Résultat à la taille d&apos;origine de votre photo ({img?.naturalWidth} × {img?.naturalHeight} px). Pour fignoler un détail, utilisez ensuite l&apos;outil Retouche photo.</p>
        </div>
      </div>
    </div>
  );
}
