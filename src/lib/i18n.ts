"use client";
// Langue du site : français (défaut) ou anglais. Mémorisée dans l'appareil.
export type Lang = "fr" | "en";
const KEY = "naamou_lang"; // sans préfixe "naamouapps:" pour échapper au purge des données invité

export function getLang(): Lang {
  try { return (localStorage.getItem(KEY) as Lang) === "en" ? "en" : "fr"; } catch { return "fr"; }
}
export function setLang(l: Lang) {
  try { localStorage.setItem(KEY, l); } catch { /* */ }
  if (typeof document !== "undefined") document.documentElement.lang = l;
  if (typeof window !== "undefined") window.dispatchEvent(new Event("naamou-lang"));
}
