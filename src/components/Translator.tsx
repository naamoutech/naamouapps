"use client";
import { useEffect } from "react";
import { usePathname } from "next/navigation";
import DICT_BASE from "@/lib/dict-en";
import DICT_TOOLS from "@/lib/dict-en-tools";
import DICT_TOOLS2 from "@/lib/dict-en-tools2";
import { getLang } from "@/lib/i18n";

// Normalise apostrophes et espaces pour que la correspondance marche quelle que soit la source.
function norm(s: string): string {
  return s.replace(/[’‘ʼ]/g, "'").replace(/[    ⁠]/g, " ").replace(/\s+/g, " ").trim();
}
const RAW: Record<string, string> = { ...DICT_BASE, ...DICT_TOOLS, ...DICT_TOOLS2 };
const DICT: Record<string, string> = {};
for (const k in RAW) DICT[norm(k)] = RAW[k];

const SKIP_TAGS = new Set(["SCRIPT", "STYLE", "NOSCRIPT", "CODE", "PRE", "TEXTAREA", "INPUT", "OPTION"]);
const MARK = "__naamou_en";

// Règles pour les textes avec un nombre/variable (le dictionnaire exact ne peut pas les couvrir).
const RULES: Array<[RegExp, (m: RegExpMatchArray) => string]> = [
  [/^(\d[\d\s.,]*)\s*mots?$/i, (m) => `${m[1]} words`],
  [/^(\d[\d\s.,]*)\s*caractères?$/i, (m) => `${m[1]} characters`],
  [/^(\d[\d\s.,]*)\s*clients?$/i, (m) => `${m[1]} clients`],
  [/^(\d[\d\s.,]*)\s*articles?$/i, (m) => `${m[1]} items`],
  [/^(\d[\d\s.,]*)\s*billets?$/i, (m) => `${m[1]} tickets`],
  [/^(\d[\d\s.,]*)\s*pages?$/i, (m) => `${m[1]} pages`],
  [/^Page\s+(\d+)\s*\/\s*(\d+)$/i, (m) => `Page ${m[1]} / ${m[2]}`],
  [/^(\d+)\s*\/\s*(\d+)\s*sélectionnées?$/i, (m) => `${m[1]} / ${m[2]} selected`],
  [/^Voir plus \((\d+)\) ▾$/, (m) => `See more (${m[1]}) ▾`],
];

function lookup(s: string): string | null {
  const k = norm(s);
  if (Object.prototype.hasOwnProperty.call(DICT, k)) return DICT[k];
  for (const [re, fn] of RULES) {
    const m = s.match(re);
    if (m) return fn(m);
  }
  return null;
}

function translateTextNodes(root: ParentNode) {
  const walker = document.createTreeWalker(root as Node, NodeFilter.SHOW_TEXT, {
    acceptNode(n) {
      const p = (n as Text).parentElement;
      if (!p) return NodeFilter.FILTER_REJECT;
      if (SKIP_TAGS.has(p.tagName)) return NodeFilter.FILTER_REJECT;
      if (p.isContentEditable) return NodeFilter.FILTER_REJECT;
      return NodeFilter.FILTER_ACCEPT;
    },
  });
  const nodes: Text[] = [];
  while (walker.nextNode()) nodes.push(walker.currentNode as Text);
  for (const n of nodes) {
    const raw = n.nodeValue || "";
    const trimmed = raw.trim();
    if (!trimmed) continue;
    const en = lookup(trimmed);
    if (en != null && en !== trimmed) n.nodeValue = raw.replace(trimmed, en);
  }
}

function translateAttrs(root: ParentNode) {
  (root as Element).querySelectorAll?.("[placeholder]").forEach((el) => {
    const v = el.getAttribute("placeholder")?.trim();
    if (v) { const en = lookup(v); if (en != null) el.setAttribute("placeholder", en); }
  });
  (root as Element).querySelectorAll?.("[aria-label]").forEach((el) => {
    const v = el.getAttribute("aria-label")?.trim();
    if (v) { const en = lookup(v); if (en != null) el.setAttribute("aria-label", en); }
  });
  (root as Element).querySelectorAll?.("[title]").forEach((el) => {
    const v = el.getAttribute("title")?.trim();
    if (v) { const en = lookup(v); if (en != null) el.setAttribute("title", en); }
  });
  // <option> : traduire le texte affiché, garder la value d'origine
  (root as Element).querySelectorAll?.("option").forEach((el) => {
    const v = el.textContent?.trim();
    if (v) { const en = lookup(v); if (en != null && el.textContent !== en) el.textContent = en; }
  });
  // boutons submit/reset avec value
  (root as Element).querySelectorAll?.("input[type=submit],input[type=button]").forEach((el) => {
    const v = (el as HTMLInputElement).value?.trim();
    if (v) { const en = lookup(v); if (en != null) (el as HTMLInputElement).value = en; }
  });
}

function translateAll() {
  if (getLang() !== "en") return;
  translateTextNodes(document.body);
  translateAttrs(document.body);
  document.body.setAttribute(MARK, "1");
}

export default function Translator() {
  const pathname = usePathname();

  useEffect(() => {
    const lang = getLang();
    document.documentElement.lang = lang;
    // Tout changement de langue recharge la page : montage propre dans la bonne langue.
    // On signale un rechargement volontaire pour ne pas déclencher le popup de fermeture.
    const onLang = () => {
      (window as unknown as { __naamouReload?: boolean }).__naamouReload = true;
      try { sessionStorage.setItem("naamou_skip_reload_home", "1"); } catch { /* */ }
      location.reload();
    };
    window.addEventListener("naamou-lang", onLang);
    if (lang !== "en") return () => window.removeEventListener("naamou-lang", onLang);

    // passe initiale + passes différées (contenu chargé après coup)
    translateAll();
    const timers = [60, 250, 700, 1500].map((d) => setTimeout(translateAll, d));

    let scheduled = false;
    const obs = new MutationObserver(() => {
      if (scheduled) return;
      scheduled = true;
      requestAnimationFrame(() => { scheduled = false; translateAll(); });
    });
    obs.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ["placeholder", "aria-label", "title"] });

    return () => {
      timers.forEach(clearTimeout);
      obs.disconnect();
      window.removeEventListener("naamou-lang", onLang);
    };
  }, [pathname]);

  return null;
}
