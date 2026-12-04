"use client";
// Offre de l'utilisateur. Le gratuit (visiteur sans compte) a les options de base.
// Pro et Entreprise débloquent toutes les options (modèles, en-tête, pied, logo…).
// La seule différence Pro / Entreprise est le nombre d'utilisateurs (géré côté serveur).
import { useEffect, useState } from "react";
import { load, save } from "./storage";

export type Plan = "gratuit" | "pro" | "entreprise";

interface Auth { token?: string; plan?: Plan; name?: string; until?: string }

const EVT = "naamou-plan";

// L'état de connexion est rempli par l'Espace Pro (connexion / code d'activation).
// Tant que personne n'est connecté, tout le monde est « gratuit ».
export function getAuth(): Auth {
  return load<Auth>("auth", {});
}

export function getPlan(): Plan {
  const a = getAuth();
  if (a.plan === "pro" || a.plan === "entreprise") {
    // abonnement expiré -> on repasse en gratuit
    if (a.until && new Date(a.until).getTime() < Date.now()) return "gratuit";
    return a.plan;
  }
  return "gratuit";
}

// Débloqué pour Pro et Entreprise (toutes les options payantes).
export const isPremium = (p: Plan = getPlan()) => p === "pro" || p === "entreprise";

// Aperçu local (test) : force l'offre sur CET appareil, en attendant le serveur Espace Pro.
// Ne remplace pas la vraie activation par code (serveur) : c'est uniquement pour vérifier l'affichage.
export function setPlanLocal(plan: Plan) {
  const a = getAuth();
  const until = plan === "gratuit" ? undefined : new Date(Date.now() + 365 * 864e5).toISOString();
  save("auth", { ...a, plan, until, name: a.name || "Aperçu" });
  notifyPlanChange();
}

// À appeler après connexion / activation / déconnexion pour rafraîchir l'écran.
export function notifyPlanChange() {
  if (typeof window !== "undefined") window.dispatchEvent(new Event(EVT));
}

export function usePlan(): Plan {
  const [plan, setPlan] = useState<Plan>("gratuit");
  useEffect(() => {
    const read = () => setPlan(getPlan());
    read();
    window.addEventListener(EVT, read);
    window.addEventListener("storage", read);
    return () => {
      window.removeEventListener(EVT, read);
      window.removeEventListener("storage", read);
    };
  }, []);
  return plan;
}
