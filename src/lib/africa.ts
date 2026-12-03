// Monnaies et pays africains utilisés dans les outils

export interface Money { code: string; name: string; symbol: string; flag: string; words: string; region: string }

export const MONEYS: Money[] = [
  { code: "XOF", name: "Franc CFA (UEMOA)", symbol: "FCFA", flag: "🌍", words: "francs CFA", region: "Afrique de l'Ouest" },
  { code: "XAF", name: "Franc CFA (CEMAC)", symbol: "FCFA", flag: "🌍", words: "francs CFA", region: "Afrique centrale" },
  { code: "GNF", name: "Franc guinéen", symbol: "GNF", flag: "🇬🇳", words: "francs guinéens", region: "Afrique de l'Ouest" },
  { code: "NGN", name: "Naira nigérian", symbol: "₦", flag: "🇳🇬", words: "nairas", region: "Afrique de l'Ouest" },
  { code: "GHS", name: "Cedi ghanéen", symbol: "GH₵", flag: "🇬🇭", words: "cedis", region: "Afrique de l'Ouest" },
  { code: "SLE", name: "Leone sierra-léonais", symbol: "Le", flag: "🇸🇱", words: "leones", region: "Afrique de l'Ouest" },
  { code: "LRD", name: "Dollar libérien", symbol: "L$", flag: "🇱🇷", words: "dollars libériens", region: "Afrique de l'Ouest" },
  { code: "GMD", name: "Dalasi gambien", symbol: "D", flag: "🇬🇲", words: "dalasis", region: "Afrique de l'Ouest" },
  { code: "MRU", name: "Ouguiya mauritanien", symbol: "UM", flag: "🇲🇷", words: "ouguiyas", region: "Afrique de l'Ouest" },
  { code: "CVE", name: "Escudo cap-verdien", symbol: "Esc", flag: "🇨🇻", words: "escudos", region: "Afrique de l'Ouest" },
  { code: "CDF", name: "Franc congolais", symbol: "FC", flag: "🇨🇩", words: "francs congolais", region: "Afrique centrale" },
  { code: "RWF", name: "Franc rwandais", symbol: "FRw", flag: "🇷🇼", words: "francs rwandais", region: "Afrique de l'Est" },
  { code: "BIF", name: "Franc burundais", symbol: "FBu", flag: "🇧🇮", words: "francs burundais", region: "Afrique de l'Est" },
  { code: "KES", name: "Shilling kényan", symbol: "KSh", flag: "🇰🇪", words: "shillings kényans", region: "Afrique de l'Est" },
  { code: "UGX", name: "Shilling ougandais", symbol: "USh", flag: "🇺🇬", words: "shillings ougandais", region: "Afrique de l'Est" },
  { code: "TZS", name: "Shilling tanzanien", symbol: "TSh", flag: "🇹🇿", words: "shillings tanzaniens", region: "Afrique de l'Est" },
  { code: "ETB", name: "Birr éthiopien", symbol: "Br", flag: "🇪🇹", words: "birrs", region: "Afrique de l'Est" },
  { code: "DJF", name: "Franc djiboutien", symbol: "Fdj", flag: "🇩🇯", words: "francs djiboutiens", region: "Afrique de l'Est" },
  { code: "MGA", name: "Ariary malgache", symbol: "Ar", flag: "🇲🇬", words: "ariary", region: "Océan Indien" },
  { code: "KMF", name: "Franc comorien", symbol: "FC", flag: "🇰🇲", words: "francs comoriens", region: "Océan Indien" },
  { code: "MUR", name: "Roupie mauricienne", symbol: "Rs", flag: "🇲🇺", words: "roupies", region: "Océan Indien" },
  { code: "MAD", name: "Dirham marocain", symbol: "DH", flag: "🇲🇦", words: "dirhams", region: "Afrique du Nord" },
  { code: "DZD", name: "Dinar algérien", symbol: "DA", flag: "🇩🇿", words: "dinars algériens", region: "Afrique du Nord" },
  { code: "TND", name: "Dinar tunisien", symbol: "DT", flag: "🇹🇳", words: "dinars tunisiens", region: "Afrique du Nord" },
  { code: "EGP", name: "Livre égyptienne", symbol: "E£", flag: "🇪🇬", words: "livres égyptiennes", region: "Afrique du Nord" },
  { code: "ZAR", name: "Rand sud-africain", symbol: "R", flag: "🇿🇦", words: "rands", region: "Afrique australe" },
  { code: "AOA", name: "Kwanza angolais", symbol: "Kz", flag: "🇦🇴", words: "kwanzas", region: "Afrique australe" },
  { code: "ZMW", name: "Kwacha zambien", symbol: "ZK", flag: "🇿🇲", words: "kwachas", region: "Afrique australe" },
  { code: "MZN", name: "Metical mozambicain", symbol: "MT", flag: "🇲🇿", words: "meticais", region: "Afrique australe" },
  { code: "EUR", name: "Euro", symbol: "€", flag: "🇪🇺", words: "euros", region: "Monde" },
  { code: "USD", name: "Dollar US", symbol: "$", flag: "🇺🇸", words: "dollars américains", region: "Monde" },
  { code: "CNY", name: "Yuan chinois", symbol: "¥", flag: "🇨🇳", words: "yuans", region: "Monde" },
  { code: "AED", name: "Dirham des Émirats", symbol: "AED", flag: "🇦🇪", words: "dirhams", region: "Monde" },
];

export const money = (code: string) => MONEYS.find((m) => m.code === code);
export const moneyWords = (code: string) => money(code)?.words || code;
// Libellé court courant : on affiche « FCFA » pour les deux francs CFA
export const moneyLabel = (code: string) => (code === "XOF" || code === "XAF" ? "FCFA" : code);

// En-tête des actes officiels : pays et devise nationale (modifiables par l'utilisateur)
export const COUNTRIES: { name: string; motto: string }[] = [
  { name: "RÉPUBLIQUE DE GUINÉE", motto: "Travail – Justice – Solidarité" },
  { name: "RÉPUBLIQUE DU SÉNÉGAL", motto: "Un Peuple – Un But – Une Foi" },
  { name: "RÉPUBLIQUE DE CÔTE D'IVOIRE", motto: "Union – Discipline – Travail" },
  { name: "RÉPUBLIQUE DU MALI", motto: "Un Peuple – Un But – Une Foi" },
  { name: "BURKINA FASO", motto: "La Patrie ou la Mort, nous Vaincrons" },
  { name: "RÉPUBLIQUE DU NIGER", motto: "Fraternité – Travail – Progrès" },
  { name: "RÉPUBLIQUE DU BÉNIN", motto: "Fraternité – Justice – Travail" },
  { name: "RÉPUBLIQUE TOGOLAISE", motto: "Travail – Liberté – Patrie" },
  { name: "RÉPUBLIQUE DU CAMEROUN", motto: "Paix – Travail – Patrie" },
  { name: "RÉPUBLIQUE GABONAISE", motto: "Union – Travail – Justice" },
  { name: "RÉPUBLIQUE DU CONGO", motto: "Unité – Travail – Progrès" },
  { name: "RÉPUBLIQUE DÉMOCRATIQUE DU CONGO", motto: "Justice – Paix – Travail" },
  { name: "RÉPUBLIQUE DU TCHAD", motto: "Unité – Travail – Progrès" },
  { name: "RÉPUBLIQUE CENTRAFRICAINE", motto: "Unité – Dignité – Travail" },
  { name: "RÉPUBLIQUE ISLAMIQUE DE MAURITANIE", motto: "Honneur – Fraternité – Justice" },
  { name: "RÉPUBLIQUE DE MADAGASCAR", motto: "Fitiavana – Tanindrazana – Fandrosoana" },
  { name: "RÉPUBLIQUE DU BURUNDI", motto: "Unité – Travail – Progrès" },
  { name: "RÉPUBLIQUE DU RWANDA", motto: "Ubumwe – Umurimo – Gukunda Igihugu" },
  { name: "UNION DES COMORES", motto: "Unité – Solidarité – Développement" },
  { name: "RÉPUBLIQUE DE DJIBOUTI", motto: "Unité – Égalité – Paix" },
];

export const PAY_MODES = ["Espèces", "Orange Money", "MTN Mobile Money", "Wave", "Moov Money", "Airtel Money", "M-Pesa", "Free Money", "Virement bancaire", "Chèque", "Carte bancaire"];
