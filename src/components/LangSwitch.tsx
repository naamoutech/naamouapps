"use client";
import { useEffect, useState } from "react";
import { getLang, setLang, type Lang } from "@/lib/i18n";

export default function LangSwitch() {
  const [lang, setL] = useState<Lang>("fr");
  useEffect(() => {
    setL(getLang());
    const on = () => setL(getLang());
    window.addEventListener("naamou-lang", on);
    return () => window.removeEventListener("naamou-lang", on);
  }, []);

  const pick = (l: Lang) => { if (l !== getLang()) { setLang(l); } };

  return (
    <div className="flex shrink-0 items-center rounded-full border border-slate-300 bg-white p-0.5 text-xs font-semibold" aria-label="Langue / Language">
      <button
        type="button"
        onClick={() => pick("fr")}
        className={`rounded-full px-2 py-0.5 ${lang === "fr" ? "bg-emerald-600 text-white" : "text-slate-600"}`}
        aria-pressed={lang === "fr"}
      >FR</button>
      <button
        type="button"
        onClick={() => pick("en")}
        className={`rounded-full px-2 py-0.5 ${lang === "en" ? "bg-emerald-600 text-white" : "text-slate-600"}`}
        aria-pressed={lang === "en"}
      >EN</button>
    </div>
  );
}
