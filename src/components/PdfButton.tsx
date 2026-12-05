"use client";
import { useState } from "react";
import { downloadResultPdf, type PdfData } from "@/lib/resultpdf";

// Bouton « Télécharger en PDF » pour les outils qui produisent un résultat.
// `data` renvoie le contenu à exporter, ou null si rien à exporter (bouton désactivé).
export default function PdfButton({ data, label = "⬇ Télécharger en PDF", ghost = false }: { data: () => PdfData | null; label?: string; ghost?: boolean }) {
  const [busy, setBusy] = useState(false);
  const empty = data() === null;
  const run = async () => { const d = data(); if (!d) return; setBusy(true); try { await downloadResultPdf(d); } finally { setBusy(false); } };
  return <button className={ghost ? "btn-ghost" : "btn"} disabled={busy || empty} onClick={run}>{busy ? "PDF…" : label}</button>;
}
