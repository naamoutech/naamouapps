// Fichier central : chaque outil = une entrée. L'accueil, les catégories,
// la recherche, les outils proches et le plan du site sont générés à partir d'ici.

export type CategoryId = "bureau" | "finance" | "commerce" | "image" | "evenementiel";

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
  { id: "bureau", name: "Bureau", description: "Réunions et présence, contrats et quittances, inspection HSE, paie, lettres et CV, VPN, et vos fichiers PDF, Word, Excel.", icon: "🗂️" },
  { id: "finance", name: "Finance", description: "Convertir les monnaies et les unités, calculer la TVA, la marge, un prêt et partager des dépenses.", icon: "💱" },
  { id: "commerce", name: "Commerce", description: "Factures et reçus, ardoise clients, caisse, factures impayées, fret, QR code et tontine.", icon: "📦" },
  { id: "evenementiel", name: "Event & Daily", description: "Invitations, billetterie, badges, tirages, discours — et le studio design : visuels (50 modèles), messages, planning, logo, détourage, retouche et filigrane.", icon: "🎉" },
];

// Anciennes adresses (avant le regroupement des menus) : redirigées vers la nouvelle place
export const LEGACY_CATEGORIES: Record<string, string> = { gestion: "bureau", documents: "bureau", pratique: "", argent: "finance", fichiers: "bureau", image: "evenementiel" };
export const LEGACY_TOOLS: [string, string][] = [
  ["documents", "cv-lettre-motivation"], ["documents", "lettres-attestations"], ["gestion", "gestionnaire-taches"],
  ["gestion", "tontine-journaliere"], ["commerce", "marge-prix-de-vente"], ["pratique", "qr-code"],
  ["pratique", "convertisseur-unites"], ["pratique", "compteur-mots"],
  ["argent", "convertisseur-monnaie"], ["argent", "convertisseur-unites"], ["argent", "marge-prix-de-vente"],
  ["argent", "pret-mensualites"], ["argent", "tva-ht-ttc"],
  ["fichiers", "lecteur-fichiers"], ["fichiers", "compresser"], ["fichiers", "fusionner-pdf"],
  ["fichiers", "photos-en-pdf"], ["fichiers", "extraire-pages-pdf"],
  // Anciennes adresses /image/… → désormais dans Événementiel
  ["image", "createur-logo"], ["image", "detourage-photo"], ["image", "retouche-photo"],
  ["image", "texte-en-image"], ["image", "convertisseur-images"], ["image", "createur-visuels"],
  ["image", "modeles-messages"], ["image", "planning-publication"], ["image", "filigrane"],
];

export const tools: Tool[] = [
  {
    slug: "createur-logo",
    category: "evenementiel",
    name: "Créateur de logo",
    short: "Un logo professionnel en quelques clics, gratuit.",
    description: "Choisissez un modèle, écrivez le nom de votre entreprise, ajustez couleurs et symbole, puis téléchargez votre logo en haute qualité (PNG et SVG).",
    keywords: ["logo", "marque", "entreprise", "boutique", "design", "image", "emblème"],
    icon: "🎨",
  },
  {
    slug: "cv-lettre-motivation",
    category: "bureau",
    name: "CV et lettre de motivation",
    short: "Un CV propre et sa lettre, prêts en PDF.",
    description: "Remplissez vos informations une seule fois, choisissez un modèle de CV, générez votre lettre de motivation et téléchargez le tout en PDF ou Word.",
    keywords: ["cv", "curriculum", "lettre de motivation", "emploi", "candidature", "stage", "travail"],
    icon: "👔",
  },
  {
    slug: "lettres-attestations",
    category: "bureau",
    name: "Lettres et attestations",
    short: "Demandes, attestations, bail, vente, procuration…",
    description: "Plus de dix modèles prêts à remplir : demande d'emploi, de congé, attestation de travail, d'hébergement, de vente, acte de vente de terrain, contrat de bail, quittance, reconnaissance de dette, procuration.",
    keywords: ["lettre", "attestation", "demande", "bail", "location", "vente", "terrain", "procuration", "quittance", "démission", "congé", "hébergement", "dette", "contrat"],
    icon: "📝",
  },
  {
    slug: "gestionnaire-taches",
    category: "bureau",
    name: "Gestionnaire de tâches",
    short: "Projets, tâches, % d'avancement, diagrammes et rappels.",
    description: "Ajoutez vos tâches en une ligne, suivez l'avancement en pourcentage, visualisez tout en tableau, liste ou planning, et recevez des rappels avant les échéances.",
    keywords: ["tâche", "projet", "kanban", "planning", "équipe", "gantt", "rappel", "notification", "avancement", "todo", "organisation"],
    icon: "✅",
  },
  {
    slug: "lecteur-fichiers",
    category: "bureau",
    name: "Lecteur de fichiers",
    short: "Ouvrez PDF, Word, Excel, PowerPoint, DXF, KML, GPX…",
    description: "Ouvrez et consultez vos fichiers sans logiciel : PDF, Word, Excel, PowerPoint, images, textes, et fichiers de topographie (DXF, KML/KMZ, GPX, GeoJSON, Shapefile). Tout reste dans votre appareil.",
    keywords: ["lire", "ouvrir", "visionneuse", "pdf", "word", "docx", "excel", "xlsx", "powerpoint", "pptx", "dxf", "dwg", "kml", "kmz", "gpx", "geojson", "shapefile", "topographie", "plan", "csv"],
    icon: "👁️",
  },
  {
    slug: "detourage-photo",
    category: "evenementiel",
    name: "Détourage photo HD",
    short: "Retirez l'arrière-plan d'une photo, en haute qualité.",
    description: "Retirez automatiquement l'arrière-plan d'une photo (personne, produit, objet) et gardez la taille d'origine. Fond transparent, blanc, couleur ou image. Tout se fait dans votre appareil.",
    keywords: ["détourer", "détourage", "arrière-plan", "fond", "supprimer le fond", "transparent", "png", "photo produit", "background"],
    icon: "✂️",
  },
  {
    slug: "retouche-photo",
    category: "evenementiel",
    name: "Retouche et réparation photo",
    short: "Effacez rayures, taches et petits défauts.",
    description: "Peignez la partie abîmée ou à effacer : elle est reconstruite à partir des pixels voisins, sans dénaturer la photo. Luminosité, contraste et couleurs inclus.",
    keywords: ["retouche", "réparer", "restaurer", "vieille photo", "rayure", "tache", "effacer", "objet", "défaut", "photo"],
    icon: "🩹",
  },
  {
    slug: "tontine-journaliere",
    category: "commerce",
    name: "Tontine journalière (collecteur)",
    short: "Clients, cartes mensuelles, encaissements et commission.",
    description: "Pour les collecteurs de tontine : enregistrez vos clients, cochez les versements chaque jour, calculez votre commission (un jour de mise) et ce que chaque client recevra, puis téléchargez sa carte ou envoyez son relevé sur WhatsApp.",
    keywords: ["tontine", "collecteur", "épargne", "cotisation", "carte", "mensuelle", "journalière", "recouvrement", "mise", "commission", "fcfa", "gnf"],
    icon: "🪙",
  },
  {
    slug: "convertisseur-monnaie",
    category: "finance",
    name: "Convertisseur de monnaie",
    short: "FCFA, naira, cedi, dirham, €, $… 33 monnaies en une saisie.",
    description:
      "Tapez un montant, voyez tout de suite sa valeur dans les monnaies africaines (FCFA, franc guinéen, naira, cedi, shilling, dirham, rand…), en euros, dollars et yuans. Taux modifiables.",
    keywords: ["devise", "change", "fcfa", "cfa", "gnf", "naira", "cedi", "shilling", "dirham", "rand", "euro", "dollar", "yuan", "taux"],
    icon: "💱",
  },
  {
    slug: "cout-envoi-chine-guinee",
    category: "commerce",
    name: "Coût d'envoi Chine → Afrique",
    short: "Prix du fret avion ou bateau, dans votre monnaie locale.",
    description:
      "Entrez le poids ou les dimensions de votre colis et le tarif de votre transitaire : obtenez le coût total en dollars et dans votre monnaie (FCFA, GNF, naira, cedi…).",
    keywords: ["fret", "transitaire", "colis", "import", "chine", "conakry", "kg", "cbm", "m3", "bateau", "avion"],
    icon: "🚢",
  },
  {
    slug: "compresser",
    category: "bureau",
    name: "Compresser photo ou PDF",
    short: "Réduisez la taille pour WhatsApp et les dossiers.",
    description:
      "Allégez une photo ou un PDF directement dans votre appareil. Vos fichiers ne sont jamais envoyés sur internet.",
    keywords: ["réduire", "taille", "poids", "image", "jpg", "png", "pdf", "dossier", "whatsapp"],
    icon: "🗜️",
  },
  {
    slug: "pdf-en-word",
    category: "bureau",
    name: "PDF en Word",
    short: "Convertissez un PDF en document Word (.docx) éditable.",
    description:
      "Transformez un PDF en fichier Word (.docx) que vous pouvez modifier, directement dans votre appareil. Le texte est récupéré et réécrit en paragraphes. Vos fichiers ne sont jamais envoyés sur internet. (Un PDF scanné en image ne contient pas de texte à récupérer.)",
    keywords: ["pdf", "word", "docx", "convertir", "conversion", "éditer", "modifier", "texte", "document"],
    icon: "📝",
  },
  {
    slug: "qr-code",
    category: "commerce",
    name: "Générateur de QR code",
    short: "Lien, téléphone, WhatsApp ou texte en QR code.",
    description:
      "Créez un QR code pour votre boutique, votre numéro WhatsApp ou votre site, et téléchargez-le en image.",
    keywords: ["qr", "code", "lien", "whatsapp", "téléphone", "boutique", "scanner"],
    icon: "🔳",
  },
  {
    slug: "texte-en-image",
    category: "evenementiel",
    name: "Texte en image",
    short: "Transformez un texte en image propre à partager.",
    description:
      "Collez un texte et obtenez une image nette, fond blanc et texte noir, prête à envoyer. Plus besoin de capture d'écran.",
    keywords: ["image", "texte", "partager", "capture", "message", "citation"],
    icon: "🖼️",
  },
  {
    slug: "facture-rapide",
    category: "commerce",
    name: "Factures, reçus et devis",
    short: "Facture, devis, proforma, reçu, bon de livraison.",
    description: "Créez factures, devis, proformas, reçus de paiement et bons de livraison, avec montant en lettres, acompte et reste à payer. Vos clients et documents restent enregistrés dans l'appareil.",
    keywords: ["facture", "devis", "proforma", "reçu", "recu", "bon de livraison", "pdf", "client", "vente", "tva", "acompte", "paiement"],
    icon: "🧾",
  },
  {
    slug: "facturation-pro",
    category: "commerce",
    name: "Facturation Pro (50 modèles)",
    short: "50 modèles de factures, devis, proforma et reçus de caisse.",
    description: "Factures, devis, proformas et reçus de caisse sur 50 modèles élégants, avec TVA, remise, devise, signature électronique et export PDF. Version Pro : logo, en-tête et pied de page, cachet, envoi par e-mail et WhatsApp, fichier clients et articles. Gratuit : 5 modèles de facture + 1 reçu, téléchargement PDF et signature.",
    keywords: ["facture", "facturation", "devis", "proforma", "reçu", "recu", "reçu de caisse", "modèle", "pdf", "tva", "cachet", "signature", "logo", "client", "vente"],
    icon: "📄",
  },
  {
    slug: "marge-prix-de-vente",
    category: "finance",
    name: "Marge et prix de vente",
    short: "Trouvez le bon prix de vente selon votre marge.",
    description: "Entrez le prix d'achat et les frais : obtenez le prix de vente pour la marge voulue, ou la marge réelle d'un prix donné.",
    keywords: ["marge", "bénéfice", "prix", "vente", "achat", "commerce", "boutique"],
    icon: "📈",
  },
  {
    slug: "tva-ht-ttc",
    category: "finance",
    name: "TVA : HT ↔ TTC",
    short: "Passez du hors taxe au TTC en un clic.",
    description: "Calculez le montant TTC, HT et la TVA. Taux modifiable (18 % par défaut).",
    keywords: ["tva", "ht", "ttc", "taxe", "impôt", "facture"],
    icon: "🧮",
  },
  {
    slug: "pret-mensualites",
    category: "finance",
    name: "Prêt et mensualités",
    short: "Combien vais-je payer chaque mois ?",
    description: "Montant, taux et durée : obtenez la mensualité, le coût total du crédit et le tableau de remboursement.",
    keywords: ["prêt", "crédit", "emprunt", "mensualité", "banque", "intérêt", "microfinance"],
    icon: "🏦",
  },
  {
    slug: "fusionner-pdf",
    category: "bureau",
    name: "Fusionner des PDF",
    short: "Plusieurs PDF en un seul fichier.",
    description: "Rassemblez plusieurs PDF dans l'ordre voulu, directement dans votre appareil.",
    keywords: ["fusionner", "assembler", "combiner", "pdf", "dossier"],
    icon: "📚",
  },
  {
    slug: "photos-en-pdf",
    category: "bureau",
    name: "Photos en PDF",
    short: "Transformez vos photos de documents en un PDF.",
    description: "Ajoutez une ou plusieurs photos (pièces, reçus, pages) et obtenez un seul PDF au format A4.",
    keywords: ["photo", "image", "jpg", "png", "pdf", "scanner", "document"],
    icon: "🖨️",
  },
  {
    slug: "extraire-pages-pdf",
    category: "bureau",
    name: "Extraire des pages PDF",
    short: "Gardez seulement les pages utiles.",
    description: "Choisissez les pages à garder (ex. 1-3, 5) et téléchargez un nouveau PDF.",
    keywords: ["extraire", "diviser", "séparer", "pages", "pdf", "couper"],
    icon: "✂️",
  },
  {
    slug: "convertisseur-unites",
    category: "finance",
    name: "Convertisseur d'unités",
    short: "Tapez « 5 km en miles » : réponse immédiate.",
    description: "Longueurs, poids, volumes, surfaces, températures : une seule barre, la réponse s'affiche pendant que vous tapez.",
    keywords: ["unité", "conversion", "km", "kg", "litre", "mètre", "pouce", "température", "hectare"],
    icon: "📏",
  },
  {
    slug: "lien-whatsapp",
    category: "commerce",
    name: "Lien WhatsApp",
    short: "Un lien pour qu'on vous écrive en un clic.",
    description: "Créez un lien WhatsApp avec votre numéro et un message déjà écrit, à mettre sur vos réseaux ou vos affiches.",
    keywords: ["whatsapp", "lien", "contact", "boutique", "message", "réseaux"],
    icon: "💬",
  },
  {
    slug: "compteur-mots",
    category: "bureau",
    name: "Compteur de mots",
    short: "Mots, caractères et temps de lecture.",
    description: "Collez un texte pour compter les mots, les caractères et les phrases, et estimer le temps de lecture.",
    keywords: ["mots", "caractères", "compter", "texte", "lettres", "lecture"],
    icon: "🔤",
  },
  {
    slug: "carte-invitation", category: "evenementiel", name: "Carte d'invitation",
    short: "Invitation à partager : présence, photos, programme, cadeau.",
    description: "Créez une belle page d'invitation (mariage, baptême, événement) à partager par lien ou WhatsApp : vos invités confirment leur présence, voient le programme, le dress code, les photos et l'itinéraire. Suivi des réponses et export.",
    keywords: ["invitation", "mariage", "baptême", "événement", "rsvp", "présence", "carton", "faire-part"], icon: "🎉",
  },
  {
    slug: "ardoise-credits", category: "commerce", name: "Ardoise / crédits clients",
    short: "Qui a acheté à crédit, combien il doit, relance WhatsApp.",
    description: "Tenez l'ardoise de vos clients : crédits (achats) et paiements, solde dû par client, total général, et relance par WhatsApp. Tout reste dans votre appareil.",
    keywords: ["ardoise", "crédit", "dette", "client", "boutique", "doit", "créance", "recouvrement"], icon: "📓",
  },
  {
    slug: "caisse-jour", category: "commerce", name: "Caisse du jour",
    short: "Recettes et dépenses du jour, solde et bénéfice.",
    description: "Notez les recettes et les dépenses de la journée, voyez le solde et le bénéfice net, et retrouvez l'historique par jour.",
    keywords: ["caisse", "recette", "dépense", "bénéfice", "solde", "journée", "vente", "commerce"], icon: "🧮",
  },
  {
    slug: "factures-impayees", category: "commerce", name: "Factures impayées",
    short: "Suivi des échéances, relances et total à recouvrer.",
    description: "Listez vos factures en attente, leurs échéances, le total à recouvrer et ce qui est en retard, et relancez vos clients par WhatsApp.",
    keywords: ["facture", "impayé", "échéance", "relance", "recouvrement", "retard", "créance"], icon: "⏰",
  },
  {
    slug: "etiquettes-prix", category: "commerce", name: "Étiquettes de prix",
    short: "Planche A4 d'étiquettes nom + prix à imprimer.",
    description: "Créez vos produits avec leur prix et imprimez une planche A4 d'étiquettes (nom de la boutique, nom du produit, prix) pour votre magasin.",
    keywords: ["étiquette", "prix", "produit", "boutique", "imprimer", "rayon", "magasin"], icon: "🏷️",
  },
  {
    slug: "partage-depenses", category: "finance", name: "Partage de dépenses",
    short: "Cotisation, voyage, événement : qui doit quoi.",
    description: "Partagez des dépenses à plusieurs (cotisation, baptême, voyage) : qui a payé quoi, la part de chacun, et qui doit rembourser qui.",
    keywords: ["partage", "dépense", "cotisation", "groupe", "voyage", "événement", "rembourser", "diviser"], icon: "🤝",
  },
  {
    slug: "carte-visite", category: "bureau", name: "Carte de visite numérique",
    short: "Une carte + un QR code de contact à partager.",
    description: "Créez votre carte de visite avec un QR code qui enregistre vos coordonnées dans le téléphone qui le scanne. Téléchargez la carte en image ou le contact en fichier .vcf.",
    keywords: ["carte", "visite", "contact", "qr", "vcard", "coordonnées", "réseau"], icon: "💳",
  },
  {
    slug: "bulletin-paie", category: "bureau", name: "Bulletin de paie",
    short: "Salaire, primes, retenues, net à payer, en PDF.",
    description: "Établissez un bulletin de paie ou un reçu de salaire : salaire de base, primes, retenues, net à payer en lettres, signature, impression et export.",
    keywords: ["paie", "salaire", "bulletin", "fiche", "net", "employé", "reçu", "prime"], icon: "🧾",
  },
  {
    slug: "convertisseur-images", category: "evenementiel", name: "Convertisseur d'images",
    short: "Alléger, redimensionner, changer JPG/PNG/WebP.",
    description: "Réduisez le poids d'une photo, changez sa taille et son format (JPG, PNG, WebP) pour WhatsApp, Facebook ou vos documents. Plusieurs images à la fois.",
    keywords: ["image", "photo", "convertir", "compresser", "redimensionner", "jpg", "png", "webp", "alléger"], icon: "🖼️",
  },
  {
    slug: "signature-document",
    category: "bureau",
    name: "Signature électronique",
    short: "Signez un PDF : signature dessinée ou importée, nom et date.",
    description: "Importez un PDF, posez votre signature (dessinée à l'écran ou importée depuis votre appareil), votre nom et la date où vous voulez, puis téléchargez le document signé. Glisser-déposer, redimensionnable, tout dans le navigateur.",
    keywords: ["signature", "signer", "pdf", "document", "électronique", "parapher", "contrat", "signataire"],
    icon: "✍️",
  },
  {
    slug: "naamvpn",
    category: "bureau",
    name: "NaamVPN",
    short: "Votre VPN privé sur votre serveur, gratuit.",
    description: "Créez votre propre VPN en quelques minutes : connexion chiffrée sur le Wi-Fi public, adresse IP cachée, tunnel partiel. Script d'installation du serveur et QR codes pour vos appareils, clés créées dans votre navigateur.",
    keywords: ["vpn", "naamvpn", "wifi", "sécurité", "ip", "privé", "wireguard", "tunnel", "connexion"],
    icon: "/naamvpn-icon.png",
  },
  {
    slug: "quittance-loyer", category: "bureau", name: "Quittance de loyer",
    short: "Reçu de loyer A4 à remettre au locataire.",
    description: "Établissez une quittance de loyer : bailleur, locataire, logement, période, loyer et charges, montant en lettres, signature, impression et export.",
    keywords: ["quittance", "loyer", "reçu", "bailleur", "locataire", "location", "logement", "charges"], icon: "🏠",
  },
  {
    slug: "reconnaissance-dette", category: "bureau", name: "Reconnaissance de dette",
    short: "Document de prêt entre particuliers, signé.",
    description: "Rédigez une reconnaissance de dette : débiteur, créancier, montant en lettres, échéance et modalités de remboursement, témoin, signature, impression et export.",
    keywords: ["reconnaissance", "dette", "prêt", "emprunt", "créancier", "débiteur", "remboursement", "argent"], icon: "📝",
  },
  {
    slug: "recu-cotisation", category: "bureau", name: "Reçu de cotisation / don",
    short: "Reçu numéroté pour association ou tontine.",
    description: "Délivrez un reçu de cotisation, de don ou d'adhésion pour votre association ou tontine : membre, motif, montant en lettres, numéro, trésorier, impression et export.",
    keywords: ["reçu", "cotisation", "don", "association", "tontine", "adhésion", "membre", "trésorier"], icon: "🎟️",
  },
  {
    slug: "contrat-simple", category: "bureau", name: "Contrat simple",
    short: "Contrat de travail ou de prestation à remplir.",
    description: "Rédigez un contrat de travail ou de prestation de service : parties, objet, durée, rémunération, clauses modifiables, signatures, impression et export.",
    keywords: ["contrat", "travail", "prestation", "employé", "salarié", "prestataire", "embauche", "service"], icon: "📑",
  },
  {
    slug: "tableau-reunion", category: "bureau", name: "Tableau de réunion",
    short: "Colonnes et cartes à déplacer (kanban) pour vos réunions et projets.",
    description: "Organisez une réunion ou un projet avec un tableau à colonnes (à faire, en cours, terminé) et des cartes à déplacer par glisser-déposer. Ajoutez, renommez et réorganisez librement. Tout reste dans votre appareil.",
    keywords: ["tableau", "réunion", "projet", "kanban", "colonnes", "cartes", "tâches", "organisation", "équipe"], icon: "📋",
  },
  {
    slug: "createur-visuels", category: "evenementiel", name: "Créateur de visuels",
    short: "Post, story, bannière, flyer : visuels prêts pour les réseaux.",
    description: "Créez des visuels pour Facebook, WhatsApp et Instagram : post carré, story, bannière ou flyer. Fond couleur, dégradé ou photo, titre, texte, bouton, logo, puis export en image HD.",
    keywords: ["visuel", "post", "story", "bannière", "flyer", "affiche", "publicité", "infographie", "réseaux", "facebook", "instagram", "design"], icon: "🎨",
  },
  {
    slug: "modeles-messages", category: "evenementiel", name: "Modèles de messages",
    short: "Promo, nouveauté, recrutement… textes prêts + hashtags.",
    description: "Rédigez vos publications en quelques secondes : promotion, nouveau produit, ouverture, recrutement, événement, remerciement. Texte prêt avec hashtags, à copier ou partager sur WhatsApp.",
    keywords: ["message", "publication", "post", "texte", "promo", "annonce", "recrutement", "publicité", "communication", "hashtag", "communauté"], icon: "✏️",
  },
  {
    slug: "gestion-reunion", category: "bureau", name: "Gestion de réunion",
    short: "Ordre du jour, présence signée, votes, actions, compte rendu PDF.",
    description: "Organisez une réunion, une formation ou un événement : ordre du jour, liste de présence avec signatures, décisions et votes, actions à suivre, notes, rappel WhatsApp. Compte rendu exportable en PDF, tout reste dans votre appareil.",
    keywords: ["réunion", "formation", "présence", "signature", "émargement", "compte rendu", "procès-verbal", "vote", "décision", "actions", "événement"], icon: "🗒️",
  },
  {
    slug: "inspection-hse", category: "bureau", name: "Inspection HSE",
    short: "Check-list sécurité, hygiène, environnement + rapport PDF.",
    description: "Réalisez une inspection HSE (hygiène, sécurité, environnement) à partir de modèles de check-list : état conforme / non conforme, criticité, observations, score de conformité, actions correctives. Rapport exportable en PDF, hors-ligne.",
    keywords: ["hse", "sécurité", "hygiène", "environnement", "inspection", "audit", "check-list", "epi", "incendie", "chantier", "conformité", "rapport"], icon: "🦺",
  },
  {
    slug: "boite-idees", category: "bureau", name: "Boîte à idées",
    short: "Proposez un outil ou envoyez une remarque.",
    description: "Proposez un nouvel outil ou envoyez une remarque pour améliorer NaamouApps. Votre message part par e-mail, sans être enregistré sur le site.",
    keywords: ["idée", "suggestion", "proposition", "remarque", "avis", "feedback", "contact", "amélioration"], icon: "💡",
  },
  {
    slug: "planning-publication", category: "evenementiel", name: "Planning de publication",
    short: "Quoi poster chaque jour de la semaine, par réseau.",
    description: "Planifiez vos publications de la semaine : jour, heure, réseau (WhatsApp, Facebook, Instagram, TikTok) et contenu à publier, avec suivi « fait ». Planning imprimable en PDF.",
    keywords: ["planning", "publication", "calendrier", "réseaux", "community", "post", "semaine", "contenu", "programmer"], icon: "📅",
  },
  {
    slug: "filigrane", category: "evenementiel", name: "Filigrane sur photo",
    short: "Protégez vos photos avec un texte ou logo en filigrane.",
    description: "Ajoutez un filigrane (texte ou logo) sur vos photos pour les protéger : transparence, taille, position ou mosaïque qui couvre toute l'image. Export en PNG, tout dans votre appareil.",
    keywords: ["filigrane", "watermark", "protéger", "photo", "logo", "marque", "copyright", "mosaïque"], icon: "🔏",
  },
  {
    slug: "billetterie", category: "evenementiel", name: "Billetterie et tickets QR",
    short: "Billets numériques avec QR et contrôle des entrées.",
    description: "Générez des billets numériques avec QR code unique pour votre événement, imprimez-les, puis contrôlez les entrées en scannant : un billet déjà utilisé est refusé. Hors-ligne, sur votre appareil.",
    keywords: ["billet", "ticket", "billetterie", "qr", "entrée", "contrôle", "scanner", "événement", "concert", "soirée"], icon: "🎫",
  },
  {
    slug: "badges-nominatifs", category: "evenementiel", name: "Badges nominatifs",
    short: "Badges nom, fonction, organisation et QR à imprimer.",
    description: "Créez et imprimez des badges avec nom, fonction, organisation et QR code de contact pour vos conférences, formations et rencontres professionnelles. Planche A4 prête à découper.",
    keywords: ["badge", "nominatif", "conférence", "formation", "participant", "qr", "nom", "fonction", "événement"], icon: "📛",
  },
  {
    slug: "tirage-sort", category: "evenementiel", name: "Tirage au sort et roue",
    short: "Tombola, roue de cadeaux, tirage au sort.",
    description: "Organisez tombolas, jeux et tirages au sort : saisissez les participants, faites tourner la roue ou tirez un ou plusieurs gagnants au hasard. Parfait pour animer vos événements.",
    keywords: ["tirage", "sort", "roue", "tombola", "cadeau", "jeu", "hasard", "gagnant", "loterie", "animation"], icon: "🎡",
  },
  {
    slug: "annonce-deces", category: "evenementiel", name: "Annonce de décès",
    short: "Avis de décès et programme funéraire, partage WhatsApp.",
    description: "Créez avec sobriété un avis de décès, un avis de prière et un programme d'inhumation, avec message de condoléances et partage WhatsApp. Impression et export PDF.",
    keywords: ["décès", "avis", "funéraille", "inhumation", "condoléances", "prière", "deuil", "annonce", "programme"], icon: "🕊️",
  },
  {
    slug: "discours-ceremonie", category: "evenementiel", name: "Discours de cérémonie",
    short: "Discours de mariage, remerciements, annonces du MC.",
    description: "Préparez rapidement un discours de mariage, des remerciements, une introduction de maître de cérémonie, une annonce officielle ou un mot de baptême, à copier ou partager.",
    keywords: ["discours", "cérémonie", "mariage", "remerciement", "maître de cérémonie", "mc", "annonce", "baptême", "allocution"], icon: "🎤",
  },
];

export const getCategory = (id: string) => categories.find((c) => c.id === id);
export const getTool = (category: string, slug: string) =>
  tools.find((t) => t.category === category && t.slug === slug);
export const toolsIn = (id: string) => tools.filter((t) => t.category === id);

// Outils mis en avant (« Les plus utilisés ») en tête de chaque menu, par ordre d'importance.
const FEATURED: string[] = [
  // Bureau — le quotidien d'un bureau : réunions, PDF, tâches, documents de prestation
  "gestion-reunion", "tableau-reunion", "inspection-hse", "compresser", "fusionner-pdf", "extraire-pages-pdf", "photos-en-pdf", "signature-document", "gestionnaire-taches", "lecteur-fichiers", "contrat-simple",
  // Commerce — vendre et suivre l'argent au jour le jour
  "facture-rapide", "ardoise-credits", "caisse-jour", "factures-impayees", "etiquettes-prix", "qr-code",
  // Finance — calculs de tous les jours
  "convertisseur-monnaie", "marge-prix-de-vente", "tva-ht-ttc", "pret-mensualites",
  // Event & Daily — création visuelle et événements
  "createur-visuels", "carte-invitation", "billetterie", "createur-logo", "modeles-messages", "badges-nominatifs", "detourage-photo",
];
const FRANK = new Map(FEATURED.map((s, i) => [s, i]));
export const featuredIn = (id: string) => toolsIn(id).filter((t) => FRANK.has(t.slug)).sort((a, b) => FRANK.get(a.slug)! - FRANK.get(b.slug)!);
export const otherIn = (id: string) => toolsIn(id).filter((t) => !FRANK.has(t.slug));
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
