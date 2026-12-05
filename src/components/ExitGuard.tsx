"use client";
import { useEffect } from "react";
import { purgeStaleGuestData, hasUserData } from "@/lib/storage";

// 1) Au chargement, enlève les données d'un éventuel visiteur précédent (version gratuite).
// 2) Demande confirmation avant de quitter le site si des données ont été saisies
//    (en gratuit elles seront perdues ; en Pro/Entreprise elles sont conservées).
export default function ExitGuard() {
  useEffect(() => {
    purgeStaleGuestData();
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (hasUserData()) { e.preventDefault(); e.returnValue = ""; }
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, []);
  return null;
}
