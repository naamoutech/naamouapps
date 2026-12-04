import { enLettres, num } from "@/lib/format";
import { moneyLabel, moneyWords } from "@/lib/africa";

export type V = Record<string, string>;
export interface Field { k: string; label: string; ph?: string; type?: "text" | "textarea" | "date" | "number"; half?: boolean }
export interface Doc {
  kind: "lettre" | "acte";
  sender?: string[];
  recipient?: string[];
  place?: string;
  object?: string;
  title?: string;
  body: string[];
  signatures: string[];
  witnesses?: boolean;
  legalisation?: boolean;
}
export interface Model { id: string; group: string; name: string; fields: Field[]; render: (v: V) => Doc; example?: V }

const MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
export const d = (s?: string) => {
  if (!s) return "…………";
  const [y, m, day] = s.split("-").map(Number);
  return `${day === 1 ? "1er" : day} ${MOIS[m - 1]} ${y}`;
};
const fmt = (n: number) => new Intl.NumberFormat("fr-FR").format(n).replace(/[  ]/g, " ");
export const amount = (s?: string, cur0 = "GNF") => {
  const cur = (cur0 || "GNF").toUpperCase().trim() === "FCFA" ? "XOF" : (cur0 || "GNF").toUpperCase().trim();
  const n = num(s || "");
  if (!n) return "………… " + moneyLabel(cur);
  const w = enLettres(n);
  return `${fmt(n)} ${moneyLabel(cur)} (${w}${/(million|milliard)s?$/.test(w) ? " de" : ""} ${moneyWords(cur)})`;
};
const x = (s?: string) => (s && s.trim()) || "…………";
const today = () => new Date().toISOString().slice(0, 10);
const placeDate = (v: V) => `${x(v.ville)}, le ${d(v.date || today())}`;

// Champs communs
const ME: Field[] = [
  { k: "nom", label: "Votre nom complet", ph: "Mamadou Diallo" },
  { k: "adresse", label: "Votre adresse", ph: "Quartier, commune, ville" },
  { k: "tel", label: "Téléphone", ph: "+224 6XX XX XX XX", half: true },
  { k: "email", label: "E-mail (facultatif)", half: true },
];
const PLACE: Field[] = [
  { k: "ville", label: "Fait à (ville)", ph: "Conakry", half: true },
  { k: "date", label: "Date", type: "date", half: true },
];
const ID = (p: string, who: string): Field[] => [
  { k: `${p}nom`, label: `Nom complet ${who}` },
  { k: `${p}piece`, label: `Pièce d'identité ${who} (type et n°)`, ph: "CNI n° …" },
  { k: `${p}adresse`, label: `Adresse ${who}`, ph: "Quartier, commune, ville" },
  { k: `${p}tel`, label: `Téléphone ${who}`, half: true },
];
const sender = (v: V) => [x(v.nom), v.adresse, v.tel && `Tél. : ${v.tel}`, v.email].filter(Boolean) as string[];
const ident = (v: V, p: string) => `${x(v[p + "nom"])}, titulaire de la pièce d'identité ${x(v[p + "piece"])}, demeurant à ${x(v[p + "adresse"])}${v[p + "tel"] ? `, téléphone ${v[p + "tel"]}` : ""}`;

export const MODELS: Model[] = [
  // ——— Demandes ———
  {
    id: "demande-emploi", group: "Demandes", name: "Demande d'emploi",
    fields: [...ME, { k: "dest", label: "Destinataire", ph: "Monsieur le Directeur Général" }, { k: "societe", label: "Entreprise", ph: "Société …" },
      { k: "poste", label: "Poste demandé", ph: "Comptable" }, { k: "diplome", label: "Votre diplôme / formation", ph: "Licence en comptabilité" },
      { k: "experience", label: "Expérience (en une phrase)", ph: "3 ans comme assistant comptable", type: "textarea" }, ...PLACE],
    render: (v) => ({
      kind: "lettre", sender: sender(v), recipient: [x(v.dest), x(v.societe)], place: placeDate(v),
      object: `Demande d'emploi au poste de ${x(v.poste)}`,
      body: [`${x(v.dest)},`,
        `J'ai l'honneur de solliciter auprès de votre bienveillance un emploi au poste de ${x(v.poste)} au sein de ${x(v.societe)}.`,
        `Titulaire d'un(e) ${x(v.diplome)}, je dispose de ${x(v.experience)}. Rigoureux(se), disponible et motivé(e), je suis convaincu(e) de pouvoir contribuer efficacement aux objectifs de votre structure.`,
        `Je reste à votre disposition pour un entretien, à la date qui vous conviendra, afin de vous présenter plus en détail ma candidature. Vous trouverez ci-joint mon curriculum vitae.`,
        `Dans l'attente d'une suite favorable, je vous prie d'agréer, ${x(v.dest)}, l'expression de ma haute considération.`],
      signatures: [x(v.nom)],
    }),
  },
  {
    id: "demande-stage", group: "Demandes", name: "Demande de stage",
    fields: [...ME, { k: "dest", label: "Destinataire", ph: "Monsieur le Directeur des Ressources Humaines" }, { k: "societe", label: "Entreprise" },
      { k: "ecole", label: "École / université et niveau", ph: "Université de …, Licence 3" }, { k: "domaine", label: "Domaine du stage", ph: "Informatique" },
      { k: "duree", label: "Durée et période", ph: "3 mois à partir de janvier 2027" }, ...PLACE],
    render: (v) => ({
      kind: "lettre", sender: sender(v), recipient: [x(v.dest), x(v.societe)], place: placeDate(v),
      object: `Demande de stage en ${x(v.domaine)}`,
      body: [`${x(v.dest)},`,
        `Actuellement étudiant(e) à ${x(v.ecole)}, j'ai l'honneur de solliciter un stage dans le domaine ${x(v.domaine)} au sein de ${x(v.societe)}, pour une durée de ${x(v.duree)}.`,
        `Ce stage me permettra de mettre en pratique mes connaissances, d'acquérir une expérience professionnelle et de contribuer aux activités de votre entreprise avec sérieux et engagement.`,
        `Je joins à la présente mon curriculum vitae et reste disponible pour tout entretien.`,
        `Dans l'espoir d'une réponse favorable, je vous prie d'agréer, ${x(v.dest)}, l'expression de mes salutations distinguées.`],
      signatures: [x(v.nom)],
    }),
  },
  {
    id: "demande-conge", group: "Demandes", name: "Demande de congé",
    fields: [...ME, { k: "poste", label: "Votre poste / service", ph: "Agent commercial, service ventes" }, { k: "dest", label: "Destinataire", ph: "Monsieur le Directeur" },
      { k: "societe", label: "Entreprise" }, { k: "debut", label: "Du", type: "date", half: true }, { k: "fin", label: "Au (inclus)", type: "date", half: true },
      { k: "motif", label: "Type de congé / motif", ph: "congé annuel" }, ...PLACE],
    render: (v) => ({
      kind: "lettre", sender: [...sender(v), v.poste].filter(Boolean) as string[], recipient: [x(v.dest), x(v.societe)], place: placeDate(v),
      object: `Demande de ${x(v.motif)}`,
      body: [`${x(v.dest)},`,
        `Je soussigné(e) ${x(v.nom)}, ${x(v.poste)}, ai l'honneur de solliciter un ${x(v.motif)} du ${d(v.debut)} au ${d(v.fin)} inclus.`,
        `Je prendrai les dispositions nécessaires pour que mes dossiers en cours soient suivis pendant mon absence.`,
        `Dans l'attente de votre accord, je vous prie d'agréer, ${x(v.dest)}, l'expression de mes sentiments respectueux.`],
      signatures: [x(v.nom)],
    }),
  },
  {
    id: "demission", group: "Demandes", name: "Lettre de démission",
    fields: [...ME, { k: "poste", label: "Votre poste" }, { k: "dest", label: "Destinataire", ph: "Monsieur le Directeur Général" }, { k: "societe", label: "Entreprise" },
      { k: "preavis", label: "Durée du préavis", ph: "un mois" }, { k: "depart", label: "Date de départ souhaitée", type: "date" }, ...PLACE],
    render: (v) => ({
      kind: "lettre", sender: sender(v), recipient: [x(v.dest), x(v.societe)], place: placeDate(v),
      object: "Démission",
      body: [`${x(v.dest)},`,
        `Par la présente, je vous informe de ma décision de démissionner de mon poste de ${x(v.poste)} au sein de ${x(v.societe)}.`,
        `Conformément à mon contrat de travail, j'effectuerai un préavis de ${x(v.preavis)}. Mon départ interviendra donc le ${d(v.depart)}.`,
        `Je vous remercie pour la confiance accordée et pour l'expérience acquise à vos côtés. Je veillerai à faciliter la transmission de mes dossiers.`,
        `Je vous prie d'agréer, ${x(v.dest)}, l'expression de mes salutations distinguées.`],
      signatures: [x(v.nom)],
    }),
  },
  // ——— Attestations ———
  {
    id: "attestation-travail", group: "Attestations", name: "Attestation de travail",
    fields: [{ k: "signataire", label: "Nom du signataire", ph: "Ibrahima Camara" }, { k: "fonction", label: "Fonction du signataire", ph: "Directeur Général" },
      { k: "societe", label: "Entreprise" }, { k: "siege", label: "Adresse de l'entreprise" }, { k: "employe", label: "Nom de l'employé(e)" },
      { k: "poste", label: "Poste occupé" }, { k: "depuis", label: "En poste depuis le", type: "date", half: true }, { k: "contrat", label: "Type de contrat", ph: "CDI", half: true }, ...PLACE],
    render: (v) => ({
      kind: "acte", title: "ATTESTATION DE TRAVAIL", place: placeDate(v), sender: [x(v.societe), v.siege].filter(Boolean) as string[],
      body: [`Je soussigné(e) ${x(v.signataire)}, ${x(v.fonction)} de ${x(v.societe)}, sise à ${x(v.siege)},`,
        `atteste que M./Mme ${x(v.employe)} est employé(e) au sein de notre entreprise en qualité de ${x(v.poste)}, sous contrat ${x(v.contrat)}, depuis le ${d(v.depuis)} à ce jour.`,
        `En foi de quoi, la présente attestation lui est délivrée pour servir et valoir ce que de droit.`],
      signatures: [`${x(v.signataire)}\n${x(v.fonction)}\n(signature et cachet)`],
    }),
  },
  {
    id: "attestation-hebergement", group: "Attestations", name: "Attestation d'hébergement",
    fields: [...ID("h_", "de l'hébergeant"), { k: "heberge", label: "Nom de la personne hébergée" }, { k: "naissance", label: "Date de naissance de la personne hébergée", type: "date" },
      { k: "depuis", label: "Hébergé(e) depuis le", type: "date" }, ...PLACE],
    render: (v) => ({
      kind: "acte", title: "ATTESTATION D'HÉBERGEMENT", place: placeDate(v),
      body: [`Je soussigné(e) ${ident(v, "h_")},`,
        `atteste sur l'honneur héberger à mon domicile, à l'adresse ci-dessus, M./Mme ${x(v.heberge)}, né(e) le ${d(v.naissance)}, depuis le ${d(v.depuis)}.`,
        `La présente attestation est délivrée pour servir et valoir ce que de droit.`],
      signatures: [`${x(v.h_nom)}\n(signature)`], legalisation: true,
    }),
  },
  {
    id: "attestation-vente", group: "Attestations", name: "Attestation de vente (véhicule, moto, bien)",
    fields: [...ID("v_", "du vendeur"), ...ID("a_", "de l'acheteur"), { k: "bien", label: "Bien vendu (description précise)", type: "textarea", ph: "Moto de marque …, couleur …, n° de châssis …, immatriculation …" },
      { k: "prix", label: "Prix", type: "number", half: true }, { k: "devise", label: "Monnaie (FCFA, GNF, NGN…)", ph: "FCFA", half: true }, { k: "paiement", label: "Mode de paiement", ph: "en espèces, en une seule fois" }, ...PLACE],
    render: (v) => ({
      kind: "acte", title: "ATTESTATION DE VENTE", place: placeDate(v),
      body: [`Je soussigné(e) ${ident(v, "v_")}, ci-après « le Vendeur »,`,
        `certifie avoir vendu à ${ident(v, "a_")}, ci-après « l'Acheteur », le bien suivant :`,
        `${x(v.bien)}`,
        `La vente est consentie et acceptée au prix de ${amount(v.prix, v.devise || "GNF")}, payé ${x(v.paiement)}, dont le Vendeur reconnaît avoir reçu la totalité et donne bonne et valable quittance.`,
        `Le Vendeur déclare être le propriétaire légitime du bien, qu'il est libre de toute dette, gage ou litige, et le remet à l'Acheteur dans l'état où il se trouve, que l'Acheteur déclare connaître et accepter. À compter de ce jour, l'Acheteur en devient seul propriétaire et responsable.`,
        `En foi de quoi, la présente attestation est établie pour servir et valoir ce que de droit.`],
      signatures: ["Le Vendeur\n(signature précédée de « lu et approuvé »)", "L'Acheteur\n(signature précédée de « lu et approuvé »)"], witnesses: true, legalisation: true,
    }),
  },
  {
    id: "vente-terrain", group: "Contrats", name: "Acte de vente de terrain",
    fields: [...ID("v_", "du vendeur"), ...ID("a_", "de l'acheteur"),
      { k: "situation", label: "Situation du terrain", ph: "Quartier …, secteur …, commune de …, ville" }, { k: "superficie", label: "Superficie (m²)", ph: "500", half: true },
      { k: "lot", label: "N° de lot / parcelle (si connu)", half: true }, { k: "limites", label: "Limites (Nord, Sud, Est, Ouest)", type: "textarea", ph: "Nord : …  Sud : …  Est : …  Ouest : …" },
      { k: "titre", label: "Document de propriété du vendeur", ph: "titre foncier n° …, certificat de propriété, livret foncier, attestation…" },
      { k: "prix", label: "Prix", type: "number", half: true }, { k: "devise", label: "Monnaie (FCFA, GNF, NGN…)", ph: "FCFA", half: true }, { k: "paiement", label: "Modalités de paiement", ph: "en totalité à la signature" }, ...PLACE],
    render: (v) => ({
      kind: "acte", title: "ACTE DE VENTE DE TERRAIN", place: placeDate(v),
      body: [`ENTRE LES SOUSSIGNÉS :`,
        `${ident(v, "v_")}, ci-après dénommé(e) « le Vendeur », d'une part,`,
        `ET : ${ident(v, "a_")}, ci-après dénommé(e) « l'Acheteur », d'autre part,`,
        `IL A ÉTÉ CONVENU ET ARRÊTÉ CE QUI SUIT :`,
        `Article 1 – Objet. Le Vendeur vend, par les présentes, à l'Acheteur qui accepte, un terrain d'une superficie de ${x(v.superficie)} m², situé à ${x(v.situation)}${v.lot ? `, lot / parcelle n° ${v.lot}` : ""}, délimité comme suit : ${x(v.limites)}.`,
        `Article 2 – Origine de propriété. Le Vendeur déclare être le propriétaire légitime de ce terrain, en vertu de : ${x(v.titre)}, et garantit qu'il est libre de toute charge, hypothèque, occupation ou litige.`,
        `Article 3 – Prix. La présente vente est consentie et acceptée moyennant le prix de ${amount(v.prix, v.devise || "GNF")}, payé ${x(v.paiement)}. Le Vendeur reconnaît avoir reçu cette somme et en donne quittance.`,
        `Article 4 – Transfert de propriété. L'Acheteur devient propriétaire du terrain à compter de ce jour. Le Vendeur s'engage à lui remettre tous les documents de propriété et à faciliter les démarches de mutation auprès des services compétents.`,
        `Article 5 – Litiges. En cas de contestation, les parties s'engagent à rechercher une solution à l'amiable. À défaut, le litige sera porté devant les juridictions compétentes du lieu de signature du présent acte.`,
        `Fait en trois (3) exemplaires originaux, en présence des témoins ci-dessous.`],
      signatures: ["Le Vendeur\n(« lu et approuvé », signature)", "L'Acheteur\n(« lu et approuvé », signature)"], witnesses: true, legalisation: true,
    }),
  },
  {
    id: "bail", group: "Contrats", name: "Contrat de bail d'habitation (location)",
    fields: [...ID("b_", "du bailleur"), ...ID("l_", "du locataire"),
      { k: "logement", label: "Logement loué (description)", type: "textarea", ph: "Appartement de 2 chambres, 1 salon, cuisine, douche, situé à …" },
      { k: "loyer", label: "Loyer mensuel", type: "number", half: true }, { k: "devise", label: "Monnaie (FCFA, GNF, NGN…)", ph: "FCFA", half: true }, { k: "avance", label: "Mois d'avance", ph: "3", half: true },
      { k: "caution", label: "Mois de caution", ph: "2", half: true }, { k: "periodicite", label: "Paiement du loyer", ph: "mensuel, avant le 5 du mois", half: true },
      { k: "debut", label: "Début du bail", type: "date", half: true }, { k: "duree", label: "Durée", ph: "un (1) an renouvelable", half: true },
      { k: "preavis", label: "Préavis de départ", ph: "un (1) mois" }, ...PLACE],
    render: (v) => {
      const loyer = num(v.loyer);
      return {
        kind: "acte", title: "CONTRAT DE BAIL D'HABITATION", place: placeDate(v),
        body: [`ENTRE LES SOUSSIGNÉS :`,
          `${ident(v, "b_")}, ci-après dénommé(e) « le Bailleur », d'une part,`,
          `ET : ${ident(v, "l_")}, ci-après dénommé(e) « le Locataire », d'autre part,`,
          `IL A ÉTÉ CONVENU CE QUI SUIT :`,
          `Article 1 – Objet. Le Bailleur donne en location au Locataire, qui accepte, le logement suivant, à usage exclusif d'habitation : ${x(v.logement)}.`,
          `Article 2 – Durée. Le présent bail est consenti pour une durée de ${x(v.duree)}, à compter du ${d(v.debut)}. Chaque partie peut y mettre fin moyennant un préavis de ${x(v.preavis)}, donné par écrit.`,
          `Article 3 – Loyer. Le loyer est fixé à ${amount(v.loyer, v.devise)} par mois, payable selon la périodicité suivante : ${x(v.periodicite)}. À la signature, le Locataire verse ${x(v.avance)} mois de loyer d'avance${loyer && num(v.avance) ? `, soit ${amount(String(loyer * num(v.avance)), v.devise)}` : ""}.`,
          `Article 4 – Caution. Le Locataire verse une caution de ${x(v.caution)} mois de loyer${loyer && num(v.caution) ? `, soit ${amount(String(loyer * num(v.caution)), v.devise)}` : ""}. Elle lui sera restituée à son départ, après état des lieux, déduction faite des loyers impayés et du coût des éventuelles réparations à sa charge.`,
          `Article 5 – Obligations du Locataire. Le Locataire s'engage à payer le loyer aux échéances convenues, à occuper les lieux paisiblement, à les entretenir en bon état, à payer ses consommations d'eau et d'électricité, et à ne pas sous-louer ni transformer les lieux sans l'accord écrit du Bailleur.`,
          `Article 6 – Obligations du Bailleur. Le Bailleur s'engage à délivrer un logement en bon état d'usage, à en assurer la jouissance paisible et à effectuer les grosses réparations.`,
          `Article 7 – Résiliation. À défaut de paiement du loyer à son échéance, ou en cas de manquement grave à l'une des obligations ci-dessus, le présent bail pourra être résilié après mise en demeure restée sans effet.`,
          `Article 8 – Litiges. Les parties s'engagent à régler à l'amiable tout différend. À défaut, il sera soumis aux juridictions compétentes, conformément au droit en vigueur dans le pays de signature.`,
          `Fait en deux (2) exemplaires originaux, un pour chaque partie.`],
        signatures: ["Le Bailleur\n(« lu et approuvé », signature)", "Le Locataire\n(« lu et approuvé », signature)"], witnesses: true,
      };
    },
  },
  {
    id: "quittance", group: "Contrats", name: "Quittance de loyer",
    fields: [{ k: "bailleur", label: "Nom du bailleur" }, { k: "locataire", label: "Nom du locataire" }, { k: "logement", label: "Adresse du logement loué" },
      { k: "montant", label: "Montant reçu", type: "number", half: true }, { k: "devise", label: "Monnaie", ph: "FCFA", half: true }, { k: "periode", label: "Période payée", ph: "mois de décembre 2026", half: true }, ...PLACE],
    render: (v) => ({
      kind: "acte", title: "QUITTANCE DE LOYER", place: placeDate(v),
      body: [`Je soussigné(e) ${x(v.bailleur)}, propriétaire du logement situé à ${x(v.logement)},`,
        `déclare avoir reçu de M./Mme ${x(v.locataire)} la somme de ${amount(v.montant, v.devise)}, au titre du loyer pour la période : ${x(v.periode)}.`,
        `Dont quittance, sous réserve de tous mes droits.`],
      signatures: [`Le Bailleur\n${x(v.bailleur)}`],
    }),
  },
  {
    id: "reconnaissance-dette", group: "Contrats", name: "Reconnaissance de dette",
    fields: [...ID("e_", "de l'emprunteur"), ...ID("p_", "du prêteur"), { k: "montant", label: "Montant prêté", type: "number", half: true }, { k: "devise", label: "Monnaie (FCFA, GNF, NGN…)", ph: "FCFA", half: true },
      { k: "remise", label: "Date de remise de l'argent", type: "date", half: true }, { k: "echeance", label: "Date limite de remboursement", type: "date", half: true },
      { k: "modalites", label: "Modalités de remboursement", ph: "en une seule fois / par versements mensuels de …" }, ...PLACE],
    render: (v) => ({
      kind: "acte", title: "RECONNAISSANCE DE DETTE", place: placeDate(v),
      body: [`Je soussigné(e) ${ident(v, "e_")},`,
        `reconnais avoir reçu de ${ident(v, "p_")}, à titre de prêt, la somme de ${amount(v.montant, v.devise || "GNF")}, remise le ${d(v.remise)}.`,
        `Je m'engage à rembourser cette somme au plus tard le ${d(v.echeance)}, selon les modalités suivantes : ${x(v.modalites)}.`,
        `Mention manuscrite à recopier par l'emprunteur : « Bon pour la somme de ${amount(v.montant, v.devise || "GNF")} ».`,
        `Fait pour servir et valoir ce que de droit.`],
      signatures: ["L'Emprunteur\n(« lu et approuvé », signature)", "Le Prêteur\n(signature)"], witnesses: true, legalisation: true,
    }),
  },
  {
    id: "procuration", group: "Contrats", name: "Procuration",
    fields: [...ID("m_", "du mandant (vous)"), ...ID("r_", "du mandataire"), { k: "objet", label: "Ce que le mandataire pourra faire", type: "textarea", ph: "retirer en mon nom le colis n° … / effectuer les démarches de … auprès de …" },
      { k: "validite", label: "Valable jusqu'au", type: "date" }, ...PLACE],
    render: (v) => ({
      kind: "acte", title: "PROCURATION", place: placeDate(v),
      body: [`Je soussigné(e) ${ident(v, "m_")}, ci-après « le Mandant »,`,
        `donne par la présente pouvoir à ${ident(v, "r_")}, ci-après « le Mandataire »,`,
        `pour, en mon nom et pour mon compte : ${x(v.objet)}.`,
        `La présente procuration est valable jusqu'au ${d(v.validite)}. Elle est établie pour servir et valoir ce que de droit.`],
      signatures: ["Le Mandant\n(« bon pour pouvoir », signature)", "Le Mandataire\n(« bon pour acceptation », signature)"], legalisation: true,
    }),
  },
];

// Modèle standard : un exemple complet et réaliste par document, que l'utilisateur adapte ensuite.
const EXAMPLES: Record<string, V> = {
  "demande-emploi": { nom: "Mamadou Diallo", adresse: "Hamdallaye, commune de Ratoma, Conakry", tel: "+224 620 00 00 00", email: "mamadou.diallo@email.com", dest: "Monsieur le Directeur Général", societe: "Société Sahel Services", poste: "Comptable", diplome: "Licence en comptabilité et gestion", experience: "trois ans d'expérience comme assistant comptable", ville: "Conakry", date: today() },
  "demande-stage": { nom: "Aïssatou Bah", adresse: "Médina, Dakar", tel: "+221 77 000 00 00", email: "aissatou.bah@email.com", dest: "Monsieur le Directeur des Ressources Humaines", societe: "Groupe Teranga Digital", ecole: "Université Cheikh Anta Diop, Licence 3 Informatique", domaine: "le développement web", duree: "trois mois à partir de janvier 2027", ville: "Dakar", date: today() },
  "demande-conge": { nom: "Ibrahima Traoré", adresse: "Cocody, Abidjan", tel: "+225 07 00 00 00 00", email: "", poste: "Agent commercial, service des ventes", dest: "Monsieur le Directeur", societe: "Ivoire Distribution", debut: "2027-01-05", fin: "2027-01-20", motif: "congé annuel", ville: "Abidjan", date: today() },
  "demission": { nom: "Fatou Camara", adresse: "Almadies, Dakar", tel: "+221 78 000 00 00", email: "", poste: "Chargée de clientèle", dest: "Monsieur le Directeur Général", societe: "Banque Atlantique Sénégal", preavis: "un mois", depart: "2027-01-31", ville: "Dakar", date: today() },
  "attestation-travail": { signataire: "Ibrahima Camara", fonction: "Directeur Général", societe: "Entreprise Fouta BTP", siege: "Zone industrielle de Matoto, Conakry", employe: "Ousmane Barry", poste: "Chef de chantier", depuis: "2023-03-01", contrat: "CDI", ville: "Conakry", date: today() },
  "attestation-hebergement": { h_nom: "Mariama Sow", h_piece: "CNI n° 123456789", h_adresse: "Quartier Dixinn, Conakry", h_tel: "+224 621 00 00 00", heberge: "Alpha Oumar Barry", naissance: "1998-06-12", depuis: "2025-09-01", ville: "Conakry", date: today() },
  "attestation-vente": { v_nom: "Sékou Keïta", v_piece: "CNI n° 112233445", v_adresse: "Bamako-Coura, Bamako", v_tel: "+223 70 00 00 00", a_nom: "Moussa Diarra", a_piece: "CNI n° 998877665", a_adresse: "Badalabougou, Bamako", a_tel: "+223 76 00 00 00", bien: "Moto de marque Sanili, couleur rouge, année 2022, n° de châssis SNL2022XXXX, immatriculation BA-1234-MC", prix: "750000", devise: "FCFA", paiement: "en espèces, en une seule fois", ville: "Bamako", date: today() },
  "vente-terrain": { v_nom: "Amadou Baldé", v_piece: "CNI n° 445566778", v_adresse: "Labé, Guinée", v_tel: "+224 622 00 00 00", a_nom: "Kadiatou Barry", a_piece: "CNI n° 334455667", a_adresse: "Kipé, Conakry", a_tel: "+224 623 00 00 00", situation: "Quartier Sonfonia, secteur 2, commune de Ratoma, Conakry", superficie: "500", lot: "12", limites: "Nord : parcelle de M. Sow  Sud : voie publique  Est : parcelle de Mme Camara  Ouest : terrain non bâti", titre: "attestation de détention coutumière délivrée par le chef de quartier", prix: "45000000", devise: "GNF", paiement: "en totalité à la signature du présent acte", ville: "Conakry", date: today() },
  "bail": { b_nom: "Ramatoulaye Diallo", b_piece: "CNI n° 556677889", b_adresse: "Nongo, Conakry", b_tel: "+224 624 00 00 00", l_nom: "Boubacar Sylla", l_piece: "CNI n° 667788990", l_adresse: "Ratoma, Conakry", l_tel: "+224 625 00 00 00", logement: "Appartement de 2 chambres, 1 salon, cuisine et douche interne, situé à Nongo, Conakry", loyer: "1500000", devise: "GNF", avance: "3", caution: "2", periodicite: "mensuel, avant le 5 de chaque mois", debut: "2027-01-01", duree: "un (1) an renouvelable", preavis: "un (1) mois", ville: "Conakry", date: today() },
  "quittance": { bailleur: "Ramatoulaye Diallo", locataire: "Boubacar Sylla", logement: "Appartement 2 chambres, Nongo, Conakry", montant: "1500000", devise: "GNF", periode: "mois de décembre 2026", ville: "Conakry", date: today() },
  "reconnaissance-dette": { e_nom: "Mamadou Bah", e_piece: "CNI n° 778899001", e_adresse: "Kaloum, Conakry", e_tel: "+224 626 00 00 00", p_nom: "Fatoumata Camara", p_piece: "CNI n° 889900112", p_adresse: "Dixinn, Conakry", p_tel: "+224 627 00 00 00", montant: "5000000", devise: "GNF", remise: today(), echeance: "2027-06-30", modalites: "par versements mensuels de 500 000 GNF", ville: "Conakry", date: today() },
  "procuration": { m_nom: "Ousmane Diallo", m_piece: "CNI n° 990011223", m_adresse: "Hamdallaye, Conakry", m_tel: "+224 629 00 00 00", r_nom: "Alseny Keïta", r_piece: "CNI n° 001122334", r_adresse: "Matam, Conakry", r_tel: "+224 628 00 00 00", objet: "retirer en mon nom le colis n° 00000 à la poste et signer tout document nécessaire à ce retrait", validite: "2027-03-31", ville: "Conakry", date: today() },
};
MODELS.forEach((m) => { m.example = EXAMPLES[m.id]; });
