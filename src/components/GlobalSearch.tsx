"use client";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { tools, categories } from "@/lib/tools";

const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
const catName = (id: string) => categories.find((c) => c.id === id)?.name || id;
const index = tools.map((t) => ({ t, hay: norm([t.name, t.short, (t.keywords || []).join(" "), catName(t.category)].join(" ")) }));
// Mots vides ignorés (surtout utile pour la voix : « je veux fusionner des pdf » → « fusionner », « pdf »)
const STOP = new Set(["de", "des", "du", "la", "le", "les", "un", "une", "pour", "qui", "que", "je", "veux", "besoin", "application", "appli", "outil", "outils", "mot", "cle", "clef", "en", "sur", "avec", "mon", "ma", "mes", "et", "a", "au", "aux", "d", "l", "faire", "cherche", "trouve", "chercher"]);

// Type minimal pour la reconnaissance vocale du navigateur
interface SpeechResultList { length: number;[i: number]: { 0: { transcript: string } } }
interface SpeechEvt { results: SpeechResultList }
interface Recognition { lang: string; interimResults: boolean; continuous: boolean; maxAlternatives: number; start(): void; stop(): void; onstart: (() => void) | null; onend: (() => void) | null; onerror: (() => void) | null; onresult: ((e: SpeechEvt) => void) | null }

export default function GlobalSearch() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [listening, setListening] = useState(false);
  const [voiceOk, setVoiceOk] = useState(false);
  const [voiceMsg, setVoiceMsg] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const recRef = useRef<Recognition | null>(null);

  useEffect(() => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const w = window as any;
    setVoiceOk(!!(w.SpeechRecognition || w.webkitSpeechRecognition));
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setOpen(true); }
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  useEffect(() => { if (open) { setVoiceMsg(""); setTimeout(() => inputRef.current?.focus(), 30); } else { stopVoice(); } }, [open]);

  const results = useMemo(() => {
    const terms = norm(q.trim()).split(/\s+/).filter((w) => w && !STOP.has(w));
    if (terms.length === 0) return [];
    // Score = nombre de mots trouvés → affiche TOUS les outils proches, les plus pertinents d'abord.
    return index.map(({ t, hay }) => ({ t, score: terms.reduce((n, w) => n + (hay.includes(w) ? 1 : 0), 0) }))
      .filter((r) => r.score > 0).sort((a, b) => b.score - a.score || a.t.name.localeCompare(b.t.name)).slice(0, 15).map((r) => r.t);
  }, [q]);

  const stopVoice = () => { try { recRef.current?.stop(); } catch { /* */ } setListening(false); };
  const startVoice = () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const w = window as any;
    const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!Ctor) { setVoiceMsg("La recherche vocale n'est pas disponible sur ce navigateur. Essayez Chrome."); return; }
    try {
      const rec: Recognition = new Ctor();
      recRef.current = rec; rec.lang = "fr-FR"; rec.interimResults = true; rec.continuous = false; rec.maxAlternatives = 1;
      rec.onstart = () => { setListening(true); setVoiceMsg(""); };
      rec.onerror = () => { setListening(false); setVoiceMsg("Micro indisponible. Autorisez le micro, puis réessayez."); };
      rec.onend = () => setListening(false);
      rec.onresult = (e: SpeechEvt) => { let t = ""; for (let i = 0; i < e.results.length; i++) t += e.results[i][0].transcript; setQ(t); };
      rec.start();
    } catch { setListening(false); setVoiceMsg("Impossible de démarrer le micro."); }
  };
  const toggleVoice = () => (listening ? stopVoice() : startVoice());
  const openAndSpeak = () => { setOpen(true); setTimeout(startVoice, 250); };

  const go = (cat: string, slug: string) => { setOpen(false); router.push(`/${cat}/${slug}/`); };
  const icon = (ic: string) => ic.startsWith("/") ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={ic} alt="" className="h-5 w-5 object-contain" /> : <span className="text-lg">{ic}</span>;

  return (
    <>
      <div className="flex items-center gap-1">
        <button onClick={() => setOpen(true)} aria-label="Rechercher un outil" className="flex items-center gap-2 rounded-lg border border-line bg-paper px-3 py-2 text-sm text-muted hover:border-brand hover:text-brand">
          <span>🔍</span><span className="hidden xl:inline">Rechercher un outil…</span>
        </button>
        <button onClick={openAndSpeak} aria-label="Rechercher par la voix" title="Rechercher par la voix" className="hidden rounded-lg border border-line bg-paper px-2.5 py-2 text-base hover:border-brand hover:bg-brand-soft xl:inline-flex">🎤</button>
      </div>

      {open && (
        <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/40 p-4 pt-[12vh]" onClick={() => setOpen(false)}>
          <div className="w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center gap-2 border-b border-line px-4">
              <span className="text-lg text-muted">🔍</span>
              <input ref={inputRef} value={q} onChange={(e) => setQ(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter" && results[0]) go(results[0].category, results[0].slug); }}
                placeholder="Rechercher ou dire : « fusionner », « extraire »…" className="w-full bg-transparent py-4 text-base outline-none" />
              <button onClick={toggleVoice} aria-label="Micro" title="Parler" className={`rounded-full px-2 py-1 text-lg ${listening ? "animate-pulse bg-red-100" : "hover:bg-paper"}`}>🎤</button>
              <button onClick={() => setOpen(false)} className="text-muted hover:text-ink" aria-label="Fermer">✕</button>
            </div>
            {listening && <p className="bg-red-50 px-4 py-2 text-center text-sm font-medium text-red-700">🎙️ Parlez maintenant… (dites le nom ou l&apos;action : « fusionner », « facture », « badge »)</p>}
            {voiceMsg && <p className="bg-amber-50 px-4 py-2 text-center text-sm text-amber-800">{voiceMsg}</p>}
            <div className="max-h-[55vh] overflow-y-auto">
              {q.trim() === "" ? (
                <p className="px-4 py-6 text-center text-sm text-muted">Tapez, ou appuyez sur 🎤 et dites ce que vous voulez faire.{!voiceOk && " (voix non disponible ici)"}</p>
              ) : results.length === 0 ? (
                <p className="px-4 py-6 text-center text-sm text-muted">Aucun outil trouvé. Proposez-le dans la <button onClick={() => go("bureau", "boite-idees")} className="text-brand underline">Boîte à idées</button>.</p>
              ) : (
                <>
                  {results.length > 1 && <p className="px-4 pt-2 text-xs text-muted">{results.length} outils proches — choisissez :</p>}
                  {results.map((t) => (
                    <button key={t.slug} onClick={() => go(t.category, t.slug)} className="flex w-full items-center gap-3 px-4 py-2.5 text-left hover:bg-paper">
                      {icon(t.icon)}
                      <span className="min-w-0"><span className="block truncate font-medium">{t.name}</span><span className="block truncate text-xs text-muted">{catName(t.category)} · {t.short}</span></span>
                    </button>
                  ))}
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
