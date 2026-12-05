"use client";
import { useEffect } from "react";
import { purgeStaleGuestData, hasUserData } from "@/lib/storage";

// 1) Au chargement, enlève les données d'un éventuel visiteur précédent (version gratuite).
// 2) Demande confirmation avant de quitter le site si des données ont été saisies
//    (en gratuit elles seront perdues ; en Pro/Entreprise elles sont conservées).
type W = Window & { __naamouReload?: boolean };

export default function ExitGuard() {
  useEffect(() => {
    purgeStaleGuestData();
    const w = window as W;
    // Un rechargement (langue, F5/Ctrl+R, navigation interne) n'est pas une fermeture :
    // on arme un indicateur temporaire pour ne PAS afficher le popup dans ces cas.
    const skip = () => { w.__naamouReload = true; setTimeout(() => { w.__naamouReload = false; }, 1500); };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "F5" || ((e.ctrlKey || e.metaKey) && (e.key === "r" || e.key === "R"))) skip();
    };
    // Clic sur un lien interne ou le logo = navigation, pas une fermeture.
    const onClick = (e: MouseEvent) => {
      const a = (e.target as HTMLElement)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (a && a.origin === location.origin && !a.target) skip();
    };
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (w.__naamouReload) return;            // rechargement / navigation : pas de popup
      if (hasUserData()) { e.preventDefault(); e.returnValue = ""; } // vraie fermeture avec données
    };
    window.addEventListener("keydown", onKey, true);
    document.addEventListener("click", onClick, true);
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => {
      window.removeEventListener("keydown", onKey, true);
      document.removeEventListener("click", onClick, true);
      window.removeEventListener("beforeunload", onBeforeUnload);
    };
  }, []);
  return null;
}
