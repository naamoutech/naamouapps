// Petites préférences gardées dans l'appareil (favoris, outils récents, réglages).
export const load = <T,>(key: string, fallback: T): T => {
  try {
    const v = localStorage.getItem("naamouapps:" + key);
    return v ? (JSON.parse(v) as T) : fallback;
  } catch {
    return fallback;
  }
};

export const save = (key: string, value: unknown) => {
  try {
    localStorage.setItem("naamouapps:" + key, JSON.stringify(value));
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
