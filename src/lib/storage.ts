// Stockage local des données des outils.
// - Gratuit : sessionStorage → données temporaires, effacées quand on quitte le site
//   (aucune donnée du visiteur précédent n'est proposée à un autre).
// - Pro / Entreprise : localStorage → données conservées pour le titulaire du compte.
// - Les clés techniques (connexion, identifiant d'appareil) restent toujours persistantes.
const PFX = "naamouapps:";
const ALWAYS_LOCAL = new Set(["auth", "deviceid"]);

function isPremium(): boolean {
  try {
    const a = JSON.parse(localStorage.getItem(PFX + "auth") || "{}");
    if (a && (a.plan === "pro" || a.plan === "entreprise")) {
      if (a.until && new Date(a.until).getTime() < Date.now()) return false;
      return true;
    }
  } catch { /* ignore */ }
  return false;
}

function backend(key: string): Storage | null {
  if (typeof window === "undefined") return null;
  if (ALWAYS_LOCAL.has(key)) return window.localStorage;
  return isPremium() ? window.localStorage : window.sessionStorage;
}

export const load = <T,>(key: string, fallback: T): T => {
  try {
    const s = backend(key);
    if (!s) return fallback;
    const v = s.getItem(PFX + key);
    return v ? (JSON.parse(v) as T) : fallback;
  } catch {
    return fallback;
  }
};

export const save = (key: string, value: unknown) => {
  try {
    const s = backend(key);
    if (!s) return;
    s.setItem(PFX + key, JSON.stringify(value));
  } catch {
    /* stockage indisponible : on continue sans */
  }
};

export const pushRecent = (id: string) => {
  const list = load<string[]>("recents", []).filter((x) => x !== id);
  save("recents", [id, ...list].slice(0, 6));
};

export const toggleFavorite = (id: string): string[] => {
  const list = load<string[]>("favoris", []);
  const next = list.includes(id) ? list.filter((x) => x !== id) : [id, ...list];
  save("favoris", next);
  return next;
};

// Clés techniques à ne jamais considérer comme « données saisies ».
const INFRA = new Set(["auth", "deviceid", "vid", "adhide", "admincfg", "recents", "favoris"].map((k) => PFX + k));

// Pour un visiteur gratuit, enlève les données persistantes laissées par un précédent
// utilisateur (ancien compte ou ancienne version) : rien du précédent ne doit apparaître.
export function purgeStaleGuestData() {
  try {
    if (typeof window === "undefined" || isPremium()) return;
    const rm: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith(PFX) && !ALWAYS_LOCAL.has(k.slice(PFX.length))) rm.push(k);
    }
    rm.forEach((k) => localStorage.removeItem(k));
  } catch { /* ignore */ }
}

// Vrai si l'utilisateur a saisi des données dans un outil (sert au popup de fermeture).
export function hasUserData(): boolean {
  try {
    if (typeof window === "undefined") return false;
    const scan = (s: Storage) => {
      for (let i = 0; i < s.length; i++) {
        const k = s.key(i);
        if (k && k.startsWith(PFX) && !INFRA.has(k)) return true;
      }
      return false;
    };
    return scan(sessionStorage) || scan(localStorage);
  } catch {
    return false;
  }
}
