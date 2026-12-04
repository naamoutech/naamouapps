// Mesure d'audience anonyme (sans cookie, sans donnée personnelle).
// N'envoie rien tant que l'API (VPS) n'est pas configurée.
import { API_BASE } from "./api";

function vid(): string {
  try { let v = localStorage.getItem("naamouapps:vid"); if (!v) { v = Math.random().toString(36).slice(2) + Date.now().toString(36); localStorage.setItem("naamouapps:vid", v); } return v; }
  catch { return ""; }
}
const device = () => (typeof window !== "undefined" && window.innerWidth < 768 ? "mobile" : "desktop");

export function track(kind: "page" | "tool", path: string) {
  if (!API_BASE || typeof navigator === "undefined") return;
  try {
    const body = JSON.stringify({ kind, path, vid: vid(), device: device() });
    const url = API_BASE + "/track";
    if (navigator.sendBeacon) navigator.sendBeacon(url, new Blob([body], { type: "application/json" }));
    else fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body, keepalive: true }).catch(() => {});
  } catch { /* la mesure ne doit jamais gêner l'utilisateur */ }
}
