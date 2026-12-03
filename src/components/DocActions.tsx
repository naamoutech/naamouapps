"use client";
import { download } from "@/lib/format";

// Page autonome contenant seulement le document A4 (pour l'impression / PDF)
export function printableHtml() {
  const el = document.getElementById("print-area");
  if (!el) return "";
  const styles = Array.from(document.querySelectorAll('style, link[rel="stylesheet"]')).map((n) => n.outerHTML).join("");
  const clone = el.cloneNode(true) as HTMLElement;
  clone.removeAttribute("contenteditable");
  clone.querySelectorAll(".no-print").forEach((n) => n.remove());
  clone.querySelectorAll("[contenteditable]").forEach((n) => n.removeAttribute("contenteditable"));
  clone.style.transform = "none";
  clone.style.boxShadow = "none";
  return `<!doctype html><html lang="fr"><head><meta charset="utf-8"><base href="${location.origin}/">${styles}
<style>@page{size:A4;margin:0}html,body{margin:0;padding:0;background:#fff}#print-area{box-shadow:none!important;-webkit-print-color-adjust:exact;print-color-adjust:exact}
@media print{body *{visibility:visible!important}#print-area{position:static!important}}</style></head><body>${clone.outerHTML}</body></html>`;
}

export default function DocActions({ name }: { name: string }) {
  const print = () => {
    const html = printableHtml();
    if (!html) return;
    const frame = document.createElement("iframe");
    frame.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0";
    document.body.appendChild(frame);
    const doc = frame.contentDocument!;
    doc.open(); doc.write(html); doc.close();
    const go = () => {
      const prev = document.title;
      document.title = name;
      frame.contentWindow?.focus();
      frame.contentWindow?.print();
      document.title = prev;
      setTimeout(() => frame.remove(), 1000);
    };
    // laisse le temps aux styles et images de se charger
    setTimeout(go, 400);
  };
  const word = () => {
    const el = document.getElementById("print-area");
    if (!el) return;
    const c = el.cloneNode(true) as HTMLElement;
    c.querySelectorAll(".no-print").forEach((n) => n.remove());
    const html = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word"><head><meta charset="utf-8"><style>body{font-family:Arial,sans-serif}</style></head><body>${c.innerHTML}</body></html>`;
    download(new Blob(["﻿", html], { type: "application/msword" }), `${name}.doc`);
  };
  return (
    <div className="flex flex-wrap gap-3">
      <button className="btn" onClick={print}>Télécharger en PDF / Imprimer</button>
      <button className="btn-ghost" onClick={word}>Télécharger en Word</button>
      <p className="w-full text-xs text-muted">Pour le PDF : choisissez « Enregistrer au format PDF » dans la fenêtre d'impression.</p>
    </div>
  );
}
