// Adresse de l'API Espace Pro (sur ton VPS). Définie au build via NEXT_PUBLIC_API_BASE.
// Tant qu'elle est vide, la mesure d'audience et les comptes restent inactifs (le site marche normalement).
export const API_BASE = (process.env.NEXT_PUBLIC_API_BASE || "https://api.naamouapps.com").replace(/\/$/, "");
