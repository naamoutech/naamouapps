// Fichier central : chaque outil = une entrée. L'accueil, les catégories,
// la recherche, les outils proches et le plan du site sont générés à partir d'ici.

export type CategoryId = "argent" | "commerce" | "fichiers" | "pratique";

export interface Category {
  id: CategoryId;
  name: string;
  description: string;
  icon: string;
}

export interface Tool {
  slug: string;
  category: CategoryId;
  name: string;
  short: string;
  description: string;
  keywords: string[];
  icon: string;
}

export const categories: Category[] = [
  { id: "argent", name: "Argent", description: "Convertir et calculer en GNF, euro, dollar, yuan.", icon: "💱" },
  { id: "commerce", name: "Commerce", description: "Outils pour importer, vendre et calculer ses coûts.", icon: "📦" },
  { id: "fichiers", name: "Fichiers", description: "Alléger et préparer vos photos et PDF.", icon: "📄" },
  { id: "pratique", name: "Pratique", description: "Petits outils du quotidien, prêts en un clic.", icon: "🧰" },
];

export const tools: Tool[] = [
  {
    slug: "convertisseur-monnaie",
    category: "argent",
    name: "Convertisseur de monnaie",
    short: "GNF, €, $ et ¥ en une seule saisie.",
    description:
      "Tapez un montant, voyez tout de suite sa valeur en francs guinéens, euros, dollars et yuans. Taux modifiables.",
    keywords: ["devise", "change", "gnf", "franc guinéen", "euro", "dollar", "yuan", "taux"],
    icon: "💱",
  },
  {
    slug: "cout-envoi-chine-guinee",
    category: "commerce",
    name: "Coût d'envoi Chine → Guinée",
    short: "Calculez le prix du fret avion ou bateau en GNF.",
    description:
      "Entrez le poids ou les dimensions de votre colis et le tarif de votre transitaire : obtenez le coût total en dollars et en GNF.",
    keywords: ["fret", "transitaire", "colis", "import", "chine", "conakry", "kg", "cbm", "m3", "bateau", "avion"],
    icon: "🚢",
  },
  {
    slug: "compresser",
    category: "fichiers",
    name: "Compresser photo ou PDF",
    short: "Réduisez la taille pour WhatsApp et les dossiers.",
    description:
      "Allégez une photo ou un PDF directement dans votre appareil. Vos fichiers ne sont jamais envoyés sur internet.",
    keywords: ["réduire", "taille", "poids", "image", "jpg", "png", "pdf", "dossier", "whatsapp"],
    icon: "🗜️",
  },
  {
    slug: "qr-code",
    category: "pratique",
    name: "Générateur de QR code",
    short: "Lien, téléphone, WhatsApp ou texte en QR code.",
    description:
      "Créez un QR code pour votre boutique, votre numéro WhatsApp ou votre site, et téléchargez-le en image.",
    keywords: ["qr", "code", "lien", "whatsapp", "téléphone", "boutique", "scanner"],
    icon: "🔳",
  },
  {
    slug: "texte-en-image",
    category: "pratique",
    name: "Texte en image",
    short: "Transformez un texte en image propre à partager.",
    description:
      "Collez un texte et obtenez une image nette, fond blanc et texte noir, prête à envoyer. Plus besoin de capture d'écran.",
    keywords: ["image", "texte", "partager", "capture", "message", "citation"],
    icon: "🖼️",
  },
];

export const getCategory = (id: string) => categories.find((c) => c.id === id);
export const getTool = (category: string, slug: string) =>
  tools.find((t) => t.category === category && t.slug === slug);
export const toolsIn = (id: string) => tools.filter((t) => t.category === id);
export const toolPath = (t: Tool) => `/${t.category}/${t.slug}/`;

export const relatedTools = (t: Tool, n = 3) => {
  const same = tools.filter((x) => x.category === t.category && x.slug !== t.slug);
  const others = tools.filter((x) => x.category !== t.category);
  return [...same, ...others].slice(0, n);
};

const norm = (s: string) =>
  s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

export const searchTools = (q: string) => {
  const words = norm(q).split(/\s+/).filter(Boolean);
  if (!words.length) return tools;
  return tools.filter((t) => {
    const hay = norm([t.name, t.short, t.description, ...t.keywords].join(" "));
    return words.every((w) => hay.includes(w));
  });
};
