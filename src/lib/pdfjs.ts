// Chargement robuste de pdf.js. Certains hébergeurs servent mal les fichiers .mjs
// (mauvais type MIME ou 404), ce qui empêche le worker de se charger. On récupère
// donc le worker nous-mêmes et on le lance depuis un Blob local (le type MIME du
// serveur n'intervient plus), avec repli sur le chemin direct.
let ready: Promise<typeof import("pdfjs-dist/legacy/build/pdf.mjs")> | null = null;

export function getPdfjs() {
  if (ready) return ready;
  ready = (async () => {
    const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
    try {
      const res = await fetch("/pdf.worker.min.mjs");
      if (!res.ok) throw new Error("worker introuvable");
      const url = URL.createObjectURL(new Blob([await res.text()], { type: "text/javascript" }));
      try { pdfjs.GlobalWorkerOptions.workerPort = new Worker(url, { type: "module" }); }
      catch { pdfjs.GlobalWorkerOptions.workerSrc = url; }
    } catch {
      pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
    }
    return pdfjs;
  })();
  return ready;
}
