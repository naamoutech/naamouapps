"use client";
import { useEffect, useRef, useState } from "react";

// Lecteur de QR code avec la caméra du téléphone
export default function Scanner({ onResult, onClose }: { onResult: (text: string) => void; onClose: () => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const [error, setError] = useState("");
  const cb = useRef(onResult); cb.current = onResult;

  useEffect(() => {
    let stream: MediaStream | null = null, raf = 0, stopped = false;
    const canvas = document.createElement("canvas"), ctx = canvas.getContext("2d", { willReadFrequently: true })!;
    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false });
        const v = video.current!; v.srcObject = stream; await v.play();
        type Detector = { detect: (s: CanvasImageSource) => Promise<{ rawValue: string }[]> };
        const BD = (window as unknown as { BarcodeDetector?: new (o: object) => Detector }).BarcodeDetector;
        const detector = BD ? new BD({ formats: ["qr_code"] }) : null;
        const jsQR = detector ? null : (await import("jsqr")).default;
        const tick = async () => {
          if (stopped) return;
          if (v.readyState >= 2) {
            let text = "";
            if (detector) { const r = await detector.detect(v).catch(() => []); text = r[0]?.rawValue || ""; }
            else if (jsQR) {
              const w = Math.min(640, v.videoWidth), h = Math.round((v.videoHeight / v.videoWidth) * w);
              canvas.width = w; canvas.height = h; ctx.drawImage(v, 0, 0, w, h);
              text = jsQR(ctx.getImageData(0, 0, w, h).data, w, h)?.data || "";
            }
            if (text) { stopped = true; navigator.vibrate?.(80); cb.current(text); return; }
          }
          raf = requestAnimationFrame(tick);
        };
        tick();
      } catch {
        setError("Impossible d'ouvrir la caméra. Autorisez l'accès à la caméra pour ce site, ou scannez le QR code avec l'appareil photo du téléphone.");
      }
    })();
    return () => { stopped = true; cancelAnimationFrame(raf); stream?.getTracks().forEach((t) => t.stop()); };
  }, []);

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/90 p-4">
      <p className="mb-3 text-center font-semibold text-white">Placez le QR code de la carte dans le cadre</p>
      <div className="relative w-full max-w-sm overflow-hidden rounded-2xl">
        <video ref={video} playsInline muted className="aspect-square w-full bg-black object-cover" />
        <div className="pointer-events-none absolute inset-8 rounded-xl border-4 border-accent" />
      </div>
      {error && <p className="mt-3 max-w-sm text-center text-sm text-amber-300">{error}</p>}
      <button className="mt-5 rounded-xl bg-white px-6 py-3 font-semibold text-ink" onClick={onClose}>Annuler</button>
    </div>
  );
}
