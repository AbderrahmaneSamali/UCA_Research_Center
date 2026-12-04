/*
 * Lists offered when a responsable fills in a chercheur, a doctorant or an
 * axe coordinator: the grades of the Moroccan university teaching body, the
 * établissements of the Université Cadi Ayyad (uca.ma/fr/etablissements) and
 * its accredited laboratoires and équipes de recherche (official list).
 * Anything else can still be typed by hand with « Autre ».
 */

export type OptionReferentiel = {
  /** Text stored in the dossier. */
  value: string;
  /** Text shown in the list, when different from the value. */
  label?: string;
  /** Short line under the label (abbreviation, explanation). */
  detail?: string;
  /** Other spellings already found in dossiers, and search shortcuts. */
  alias?: string[];
};

export type GroupeReferentiel = { titre?: string; options: OptionReferentiel[] };

export const GRADES: GroupeReferentiel[] = [
  {
    options: [
      {
        value: "PA",
        label: "Professeur assistant (PA)",
        detail: "Premier cadre, accessible par concours après le doctorat",
        alias: ["Professeur assistant", "Professeure assistante"],
      },
      {
        value: "PH",
        label: "Professeur habilité (PH)",
        detail: "Après l’habilitation universitaire ou par avancement de grade",
        alias: ["Professeur habilité", "Professeure habilitée"],
      },
      {
        value: "PES",
        label: "Professeur de l’enseignement supérieur (PES)",
        detail: "Grade le plus élevé : habilitation, ancienneté et recherche",
        alias: ["Professeur de l’enseignement supérieur", "Professeure de l’enseignement supérieur"],
      },
    ],
  },
];

export const ETABLISSEMENTS: GroupeReferentiel[] = [
  {
    titre: "Marrakech",
    options: [
      { value: "Faculté des Sciences Semlalia Marrakech", detail: "FSSM", alias: ["FSSM", "Faculté des Sciences Semlalia", "FSS Marrakech"] },
      { value: "Faculté des Sciences et Techniques Marrakech", detail: "FSTG", alias: ["FST Marrakech", "FSTG", "FSTG Marrakech", "FST Guéliz"] },
      { value: "Faculté des Lettres et des Sciences Humaines Marrakech", detail: "FLSH", alias: ["FLSH", "FLSH Marrakech"] },
      { value: "Faculté des Sciences Juridiques et Politiques Marrakech", detail: "FSJP", alias: ["FSJP Marrakech", "FSJES Marrakech", "FSJES"] },
      { value: "Faculté d’Économie et de Gestion Marrakech", detail: "FEG", alias: ["FEG Marrakech", "FEGM"] },
      { value: "Faculté de Médecine et de Pharmacie Marrakech", detail: "FMPM", alias: ["FMPM", "FMP Marrakech"] },
      { value: "Faculté de Langue Arabe Marrakech", detail: "FLAM", alias: ["FLAM", "FLA Marrakech"] },
      { value: "École Nationale des Sciences Appliquées Marrakech", detail: "ENSA", alias: ["ENSA Marrakech"] },
      { value: "École Nationale de Commerce et de Gestion Marrakech", detail: "ENCG", alias: ["ENCG Marrakech", "ENCG"] },
      { value: "École Normale Supérieure Marrakech", detail: "ENS", alias: ["ENS Marrakech", "ENS"] },
    ],
  },
  {
    titre: "Safi",
    options: [
      { value: "Faculté des Sciences Appliquées Safi", detail: "FSAS", alias: ["FSA Safi"] },
      { value: "Faculté des Sciences Humaines et Sociales Safi", detail: "FSHS", alias: ["FSHS Safi"] },
      { value: "Faculté des Langues, Lettres et Arts Safi", detail: "FLLA", alias: ["FLLA Safi"] },
      { value: "Faculté d’Économie et de Gestion Safi", detail: "FEG Safi", alias: ["FEG Safi"] },
      { value: "Faculté des Sciences Juridiques et Politiques Safi", detail: "FSJP Safi", alias: ["FSJP Safi"] },
      { value: "École Nationale des Sciences Appliquées Safi", detail: "ENSAS", alias: ["ENSA Safi", "ENSAS"] },
      { value: "École Supérieure de Technologie Safi", detail: "EST Safi", alias: ["EST Safi", "ESTS"] },
    ],
  },
  {
    titre: "Essaouira",
    options: [{ value: "École Supérieure de Technologie Essaouira", detail: "EST Essaouira", alias: ["EST Essaouira", "ESTE"] }],
  },
  {
    titre: "El Kelaâ des Sraghna",
    options: [
      { value: "Faculté des Sciences Juridiques et Politiques El Kelaâ des Sraghna", detail: "FSJP", alias: ["FSJP El Kelaâ"] },
      { value: "Faculté d’Économie et de Gestion El Kelaâ des Sraghna", detail: "FEG", alias: ["FEG El Kelaâ"] },
      { value: "École Supérieure de Technologie El Kelaâ des Sraghna", detail: "EST", alias: ["EST El Kelaâ", "ESTK"] },
    ],
  },
];

const noms = (liste: string[]): OptionReferentiel[] => liste.map((value) => ({ value }));

export const LABORATOIRES: GroupeReferentiel[] = [
  {
    titre: "Laboratoires",
    options: noms([
      "Laboratoire Matériaux, Procédés, Environnement et Qualité",
      "Laboratoire de Modélisation et Combinatoire",
      "Laboratoire de Physique fondamentale et appliquée",
      "Laboratoire de Chimie Analytique et Moléculaire",
      "Laboratoire de Modélisation des Systèmes Complexes",
      "Laboratoire Ingénierie des Systèmes & Applications",
      "Laboratoire de Mathématiques Informatique et Systèmes de communication",
      "Laboratoire de Recherches en Gestion des organisations",
      "تكامل المناهج في تحليل الخطاب",
      "Laboratoire Interdisciplinaire de Recherche en didactique, Education et Formation",
      "Laboratoire de recherche en Linguistique et Referentiels culturels (مختبر البحث في اللسانيات و انساق الثقافات)",
      "Laboratoire de Géomorphologie, Environnement & Société",
      "Laboratoire de Philosophie et Société du Savoir",
      "Laboratoire des Sciences sociales et transformations sociétales",
      "Translation, Intercultural Communication and Knowledge Integration (الترجمة والتواصل بين الثقافات وتكامل المعارف)",
      "Laboratoire des Etudes sur les Ressources, Mobilité et Attractivité",
      "Laboratoire Langue Identité Médias Patrimoine Culture Tourisme",
      "Le Maroc et le bassin occidental de la Méditerranée (Histoire, patrimoine, ressources)",
      "Laboratoire d’études de jurisprudence et de recherche et de questions de migration et de minorités (مختبر الدراسات والبحوث الفقهية وقضايا الهجرة والأقليات)",
      "Discourse Analysis and Knowledge Systems Laboratory (مختبر تحليل الخطاب وأنساق المعارف)",
      "Mathématiques, Informatique et Modélisation des Systèmes Complexes",
      "مختبر اللغة و النص",
      "Laboratoire de Recherche des Maladies Infectieuses",
      "Laboratoire de Recherche Morpho Sciences",
      "Laboratoire BioSciences et Santé",
      "Laboratoire de recherche l’enfance la santé et le développement",
      "Laboratoire d’Ingénierie Informatique et Systèmes",
      "Laboratoire de Géoressources, Géoenvironnement et Génie civil",
      "Laboratoire des Systèmes électriques, efficacité énergétique et télécommunications (LSEEET)",
      "Laboratoire Matériaux innovants, Énergie et développement durable",
      "Laboratoire de Neurosciences Expérimentale, Clinique et de l’Environnement",
      "Laboratoire Interdisciplinaire de Recherches et d’Etudes en Management des organisations et Droit de l’entreprise",
      "Laboratoire fédératif QUALIMAT – GRTE – DROIT-SOCIETE",
      "Laboratoire de recherche en politique pénale et droit comparé (مختبر البحث في السياسة الجنائية و القانون المقارن)",
      "Laboratoire de recherche en Innovation, responsabilités et Développement Durable",
      "Laboratoire Nouvelles Pratiques de Gestion",
      "Laboratoire de Recherche en Economie de l’Energie, Environnement et Ressources",
      "Laboratoire de Recherche en Economie Sociale et Solidaire, Gouvernance et Développement",
      "مختبر الدراسات القانونية المدنية والعقارية",
      "Laboratoire des Etudes Constitutionnelles et d’Analyse des Crises et des Politiques",
      "مختبر الدراسات و الابحاث الجنائية و الادارية",
      "Laboratoire de recherche juridiques et d’analyse des politiques",
      "Laboratoire de recherche sur la coopération internationale pour le développement",
      "Recherche Clinique et Epidémiologique de la Pathologie Ostéo Articulaire",
      "Agrobiotechnologie et Bioingénierie",
      "Laboratoire des Procédés pour l’Energie Durable et l’Environnement (ProcEDE)",
      "Laboratoire Bioressources et Sécurité Sanitaire des Aliments",
      "Laboratoire de Mathématiques Appliquées et Informatique",
      "Laboratoire de Recherche en Développement Durable et Santé",
      "Laboratoire de Physique des Hautes Énergies et Astrophysique",
      "Laboratoire d’Ingénierie des Systèmes Informatiques",
      "Laboratoire de Géosciences Semlalia",
      "Laboratoire de Mathématiques et Dynamique de Populations",
      "Laboratoire Ibn Al Banna de Mathématiques et applications",
      "Sciences Appliquées à l’Environnement et au Développement Durable",
      "Laboratoire de Biotechnologies Microbiennes, Agrosciences et Environnement",
      "Laboratoire de Mécanique des Fluides et d’Energétique",
      "Laboratoire Matériaux, Energie et Environnement",
      "Laboratoire de Chimie Appliquée et Biomasse",
      "Dynamique de la Lithosphère et Genèse de Ressources",
      "Laboratoire Eau, Biodiversité et Changement Climatique",
      "Laboratoire des Process, Signaux, Systèmes Industriels, Informatique",
      "Géosciences, Géotourisme, Risques Naturels et Télédétection",
      "Laboratoire des Sciences des Matériaux et Optimisation des Procédés",
      "Agro-Alimentaire, Biotechnologies et Valorisation des Bioressources Végétales",
      "Laboratoire de Pharmacologie, Neurobiologie, Anthropobiologie et Environnement",
      "Laboratoire de Chimie Moléculaire",
      "Langue, Communication, Pédagogie-Développement",
    ]),
  },
  {
    titre: "Équipes de recherche",
    options: noms([
      "Equipe « Signaux Aléatoires, Réseaux et Systèmes » (S.A.R.S.)",
      "Equipe Contrôle et Informatique pour les Systèmes Intelligents et Energie Verte",
      "Géométrie, Analyse Stochastique et Applications",
      "Equipe Langage, Cognition, Culture et Communication",
      "Equipe Géomorphologie, Environnement et Gestion du Littoral",
      "Equipe Environnement et Santé",
      "Equipe Représentations Culturelles et Modes de Pensée",
      "Equipe Gouvernance des Territoires et des Sociétés",
    ]),
  },
];

/** Lower case, no accents, one kind of apostrophe and dash, single spaces. */
export function normaliser(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[‘’ʼ`´]/g, "'")
    .replace(/[‐-―]/g, "-")
    .replace(/[«»"]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

/** The option a stored value stands for: same text, or a known other spelling. */
export function trouverOption(groupes: GroupeReferentiel[], value: string | null | undefined): OptionReferentiel | null {
  const cle = normaliser(value ?? "");
  if (!cle) return null;
  for (const groupe of groupes) {
    for (const option of groupe.options) {
      if (normaliser(option.value) === cle) return option;
      if (option.label && normaliser(option.label) === cle) return option;
      if (option.alias?.some((alias) => normaliser(alias) === cle)) return option;
    }
  }
  return null;
}

/** Search score for the list: every word typed must appear somewhere. */
export function correspond(search: string, texts: string[]): boolean {
  const mots = normaliser(search).split(" ").filter(Boolean);
  if (mots.length === 0) return true;
  const cible = normaliser(texts.join(" "));
  return mots.every((mot) => cible.includes(mot));
}
