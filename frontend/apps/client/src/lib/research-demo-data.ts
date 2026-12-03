export type ResearchAxis = {
  title: string;
  description: string;
  objectives: string[];
  problematic: string;
  coordinators: string[];
};

export type ResearchCenter = {
  slug: string;
  title: string;
  shortTitle: string;
  acronym: string;
  descriptor: string;
  summary: string;
  imageSlot: string;
  imageAlt: string;
  imagePath: string;
  accent: "clay" | "sand";
  contentMode: "source" | "demo";
  contentNote: string;
  sourceUrl?: string;
  statistics: {
    researchers: number | null;
    doctoralStudents: number | null;
  };
  presentation: string;
  scientificDomain: string[];
  scientificAmbition: string;
  programs: { title: string; objective: string }[];
  addedValue: string;
  territorialContribution: string[];
  governance: { overview: string; coordinators: string[] };
  federalProject: string;
  keywords: string[];
  axes: ResearchAxis[];
  researcherNote: string;
  researchers: {
    name: string;
    affiliation: string;
    status: "PERMANENT" | "ASSOCIÉ";
  }[];
  doctoralStudentNote: string;
  scientificProduction: string;
  competencies: {
    domains: string[];
    scientificSkills: string[];
    knowHow: string[];
    services: string[];
  };
  partnerships: {
    academic: string[];
    socioEconomic: string;
    networks: string;
  };
  news: string;
  projects: { title: string; description: string }[];
};

export const researchCenters: ResearchCenter[] = [
  {
    slug: "intelligence-artificielle",
    title: "Intelligence artificielle",
    shortTitle: "Intelligence artificielle",
    acronym: "IA",
    descriptor: "Données · méthodes · usages",
    summary:
      "Explorer les méthodes de l’intelligence artificielle et interroger leurs usages au service des enjeux scientifiques et humains.",
    imageSlot: "centres.intelligence-artificielle",
    imageAlt:
      "Illustration photographique d’une équipe étudiante explorant des données sur écran",
    imagePath: "/assets/slots/centres.intelligence-artificielle.webp",
    accent: "clay",
    contentMode: "demo",
    contentNote:
      "Fiche entièrement générée pour la maquette. Les axes, chiffres, personnes, publications, partenariats et actualités sont indicatifs et restent à confirmer.",
    statistics: { researchers: null, doctoralStudents: null },
    presentation:
      "Cette fiche propose un exemple de présentation pour un centre thématique consacré à l’intelligence artificielle. Elle imagine un espace de recherche interdisciplinaire qui relie méthodes, données et usages, tout en rendant visibles les hypothèses et les limites des systèmes étudiés.",
    scientificDomain: [
      "Les méthodes d’apprentissage automatique, l’analyse des données, la vision par ordinateur, le traitement du langage et les systèmes intelligents constituent ici des pistes éditoriales de démonstration.",
      "La maquette suggère également d’explorer les liens entre informatique, sciences expérimentales et sciences humaines, sans attribuer ces activités à une équipe réelle.",
    ],
    scientificAmbition:
      "Illustrer comment des approches d’intelligence artificielle pourraient contribuer à la recherche scientifique tout en documentant leurs conditions d’usage, leur fiabilité et leurs effets.",
    programs: [
      {
        title: "Méthodes & données",
        objective:
          "Exemple démo · Illustrer des démarches de préparation, d’analyse et de documentation des données.",
      },
      {
        title: "IA pour l’image et le signal",
        objective:
          "Exemple démo · Présenter des pistes d’analyse assistée appliquées à des corpus scientifiques.",
      },
      {
        title: "Langage & interaction",
        objective:
          "Exemple démo · Explorer des interfaces et outils de traitement du langage à visée de recherche.",
      },
      {
        title: "IA responsable",
        objective:
          "Exemple démo · Mettre en discussion la transparence, la robustesse et les biais possibles.",
      },
    ],
    addedValue:
      "Cette proposition éditoriale rendrait les méthodes plus lisibles, mettrait en regard les disciplines et aiderait les visiteurs à distinguer les résultats, les limites et les usages envisagés d’un projet.",
    territorialContribution: [
      "Exemple démo · Rendre les méthodes et les données de recherche plus accessibles.",
      "Exemple démo · Faire dialoguer des problématiques scientifiques avec les besoins des acteurs locaux.",
      "Exemple démo · Encourager la documentation des hypothèses, des limites et des impacts.",
      "Exemple démo · Favoriser le partage de connaissances et la réflexion sur des usages responsables.",
    ],
    governance: {
      overview:
        "La gouvernance scientifique et les responsabilités de ce centre fictif restent à renseigner par l’établissement.",
      coordinators: [],
    },
    federalProject:
      "Exemple démo · Un observatoire des méthodes et usages de l’intelligence artificielle pour la recherche, conçu comme une piste éditoriale à valider et non comme un projet existant.",
    keywords: [
      "apprentissage automatique",
      "vision par ordinateur",
      "langage",
      "données",
      "responsabilité",
      "recherche interdisciplinaire",
      "explicabilité",
      "éthique",
    ],
    axes: [
      {
        title: "Apprentissage & données",
        description:
          "Étudier comment les données structurent les modèles, leurs performances et leurs limites.",
        objectives: [
          "Exemple démo · Décrire les choix de préparation et de qualité des données.",
          "Exemple démo · Comparer les méthodes et documenter leurs limites.",
        ],
        problematic:
          "Exemple démo · Comment rendre les résultats d’un modèle compréhensibles et réutilisables dans un contexte scientifique ?",
        coordinators: [],
      },
      {
        title: "Vision & signal",
        description:
          "Explorer des méthodes d’analyse d’images et de signaux dans des contextes scientifiques variés.",
        objectives: [
          "Exemple démo · Présenter des techniques d’analyse d’images et de signaux.",
          "Exemple démo · Étudier la robustesse des résultats selon les corpus utilisés.",
        ],
        problematic:
          "Exemple démo · Dans quelles conditions l’analyse assistée complète-t-elle le travail d’observation et d’interprétation ?",
        coordinators: [],
      },
      {
        title: "Langage & systèmes intelligents",
        description:
          "Questionner les outils de traitement du langage et les nouvelles formes d’interaction numérique.",
        objectives: [
          "Exemple démo · Tester des outils de recherche, de synthèse et d’interaction.",
          "Exemple démo · Expliciter les précautions nécessaires face aux réponses générées.",
        ],
        problematic:
          "Exemple démo · Comment concevoir des interactions utiles sans masquer les erreurs ou les incertitudes ?",
        coordinators: [],
      },
      {
        title: "IA responsable",
        description:
          "Mettre en discussion la fiabilité, l’explicabilité et les effets sociaux des systèmes d’IA.",
        objectives: [
          "Exemple démo · Identifier les biais et les risques liés aux données.",
          "Exemple démo · Proposer des pratiques de transparence et de gouvernance.",
        ],
        problematic:
          "Exemple démo · Quels principes permettent d’évaluer la fiabilité, la responsabilité et l’impact d’un système ?",
        coordinators: [],
      },
    ],
    researcherNote:
      "Aucun effectif ni profil nominatif n’est renseigné dans cette proposition de démonstration.",
    researchers: [],
    doctoralStudentNote:
      "Aucun effectif ni profil nominatif n’est renseigné dans cette proposition de démonstration.",
    scientificProduction:
      "Exemple démo · Cette rubrique pourrait présenter des publications, projets, brevets et thèses après validation des données institutionnelles.",
    competencies: {
      domains: [
        "Exemple démo · Analyse et préparation de données",
        "Exemple démo · Apprentissage automatique et vision",
        "Exemple démo · Traitement du langage et interaction",
      ],
      scientificSkills: [
        "Exemple démo · Évaluation de modèles",
        "Exemple démo · Explicabilité et analyse des erreurs",
      ],
      knowHow: [
        "Exemple démo · Prototypage et expérimentation",
        "Exemple démo · Documentation des jeux de données et des méthodes",
      ],
      services: [
        "Exemple démo · Ateliers d’initiation et d’acculturation à l’IA",
        "Exemple démo · Accompagnement méthodologique à confirmer",
      ],
    },
    partnerships: {
      academic: [],
      socioEconomic:
        "À renseigner après confirmation par l’établissement; aucun partenaire réel n’est attribué dans cette maquette.",
      networks:
        "À renseigner après confirmation par l’établissement; aucun réseau réel n’est attribué dans cette maquette.",
    },
    news:
      "Exemple démo · Aucune actualité réelle n’est associée à cette fiche générée.",
    projects: [
      {
        title: "Vers des modèles plus lisibles",
        description:
          "Exemple démo · Pistes d’explicabilité pour mieux comprendre les décisions d’un modèle.",
      },
      {
        title: "Données, usages & confiance",
        description:
          "Exemple démo · Réflexion sur la qualité des données et les conditions d’un usage responsable.",
      },
    ],
  },
  {
    slug: "d2t-m",
    title:
      "Défis contemporains, transformations sociétales et Territoires au Maroc  (D2T-M)",
    shortTitle: "Défis contemporains & territoires",
    acronym: "D2T-M",
    descriptor: "Sociétés · transitions · territoires",
    summary:
      "Lire les transformations sociétales et territoriales au Maroc en croisant les échelles, les disciplines et les expériences de terrain.",
    imageSlot: "centres.d2t-m",
    imageAlt:
      "Illustration photographique d’une équipe de recherche en échange pendant une enquête de terrain urbaine",
    imagePath: "/assets/slots/centres.d2t-m.webp",
    accent: "sand",
    contentMode: "source",
    contentNote:
      "Les rubriques et indicateurs ci-dessous reprennent ou synthétisent la fiche publique du centre. Les deux projets présentés plus bas sont, eux, des exemples fictifs de cette maquette.",
    sourceUrl: "https://rech.fstg-marrakech.ac.ma/centres/3",
    statistics: { researchers: 34, doctoralStudents: 0 },
    presentation:
      "Le centre a vocation à devenir un hub universitaire de recherche-action et un laboratoire de politique publique. Il a pour ambition de produire des connaissances socialement solides, co-construites avec les acteurs publics, privés et civils, puis traduites en décisions, dispositifs et capacités.\n\nLe centre opère à l’échelle de l’UCA, avec priorité à l’ancrage régional (Marrakech-Safi), et une ouverture à des partenariats nationaux et internationaux.",
    scientificDomain: [
      "Les sociétés contemporaines traversent des bouleversements : transformation des systèmes éducatifs, évolutions des rapports de genre, dynamiques territoriales, inégalités, aspirations de la jeunesse, transition numérique et urgence écologique.",
      "La fiche place les sciences sociales au cœur de l’analyse et de l’accompagnement du changement, avec l’objectif de rapprocher la recherche scientifique, l’action publique et la société civile.",
    ],
    scientificAmbition:
      "Mettre les sciences sociales au service de l’action publique et citoyenne, pour mieux comprendre les enjeux contemporains et contribuer à l’inclusion et à la durabilité, à travers une approche interdisciplinaire et territorialisée.",
    programs: [
      {
        title: "Observatoire des transformations sociétales",
        objective:
          "Produire un diagnostic continu : tableaux de bord, cartographies des inégalités, séries d’indicateurs et perceptions citoyennes.",
      },
      {
        title: "Policy & Innovation Lab",
        objective:
          "Co-concevoir, tester et ajuster des solutions publiques ou associatives, sous forme de prototypes et de pilotes.",
      },
      {
        title: "Formation, capacités et dissémination",
        objective:
          "Transformer les résultats en compétences et ressources mobilisables, notamment par des modules sur les méthodes, l’éthique et le policy writing.",
      },
      {
        title: "Appels à projets et seed grants CTR",
        objective:
          "Soutenir l’émergence de nouvelles recherches et favoriser la production d’une première preuve.",
      },
    ],
    addedValue:
      "Le centre souhaite clarifier une vision et des valeurs mobilisatrices, s’ouvrir à une diversité de contributeurs, structurer le travail autour de défis clés et produire des livrables variés pour toucher le milieu académique, la société civile et les décideurs.",
    territorialContribution: [
      "Produire des connaissances exploitables.",
      "Traduire les connaissances en politiques ou dispositifs.",
      "Renforcer les capacités des chercheurs et des décideurs.",
      "Assurer l’ouverture, la transparence des méthodes et des résultats, ainsi que le débat contradictoire.",
    ],
    governance: {
      overview: "Coordination scientifique des axes de recherche.",
      coordinators: [
        "Mohamed Bougroum",
        "Fatima Zohra Iflahen",
        "Hassan KAMIL",
        "Mohamed Ait Hassou",
        "Souad Osikoum",
        "Mohamed Yacine AABBAR",
      ],
    },
    federalProject:
      "Structurer les travaux du centre autour de quatre axes stratégiques, en cohérence avec les priorités nationales et régionales du Maroc. L’approche interdisciplinaire mobilise les sciences sociales, le droit, la psychologie sociale, l’anthropologie et la géographie, avec une démarche participative.",
    keywords: [
      "société",
      "territoires",
      "démographie",
      "éducation",
      "emploi",
      "genre",
      "inégalités",
      "développement territorial",
      "transitions",
      "durabilité",
      "innovation",
      "gouvernance",
      "Maroc",
    ],
    axes: [
      {
        title: "Démographie, Éducation et marché du travail",
        description:
          "Analyser les évolutions démographiques, les parcours de formation et l’insertion socio-professionnelle dans une perspective territoriale.",
        objectives: [
          "Étudier les évolutions démographiques de Marrakech-Safi et leurs liens avec les trajectoires familiales et professionnelles.",
          "Analyser le marché du travail et les politiques publiques de l’emploi à l’échelle territoriale.",
          "Évaluer les politiques d’éducation-formation selon l’accès, la qualité et l’équité.",
          "Examiner les liens entre éducation, formation et emploi, ainsi que les outils de gouvernance et les projets de recherche-action.",
        ],
        problematic:
          "La fiche met en avant les transitions démographiques, la mobilisation de la jeunesse, la qualité de l’enseignement et l’inadéquation entre formation et emploi comme défis de développement.",
        coordinators: ["Mohamed Bougroum"],
      },
      {
        title: "Inégalités sociales, genre et inclusion",
        description:
          "Étudier l’égalité de genre, les disparités territoriales et l’inclusion socio-économique des groupes vulnérables.",
        objectives: [
          "Documenter les obstacles à l’autonomisation des femmes et évaluer les politiques locales d’égalité.",
          "Cartographier les disparités territoriales et étudier les politiques de décentralisation et les filets sociaux.",
          "Développer des démarches de recherche-action sur l’inclusion des personnes en situation de handicap et des populations migrantes ou réfugiées.",
        ],
        problematic:
          "La fiche décrit des inégalités sociales, économiques et territoriales persistantes, avec des discriminations de genre susceptibles d’accentuer les facteurs d’exclusion.",
        coordinators: ["Fatima Zohra Iflahen", "Hassan KAMIL"],
      },
      {
        title: "Développement territorial et durabilité",
        description:
          "Comprendre les dynamiques des territoires, la transition environnementale et la résilience face aux changements.",
        objectives: [
          "Étudier les mutations spatio-temporelles et les stratégies de planification des territoires.",
          "Explorer le management environnemental, la transition énergétique et le développement durable.",
          "Analyser les dynamiques socio-économiques dans les territoires fragiles et marginalisés.",
          "Examiner les ressources, les risques et les capacités de résilience territoriale.",
        ],
        problematic:
          "La fiche souligne les contrastes de Marrakech-Safi — métropole touristique, espaces agricoles, littoral industrialo-portuaire et zones de montagne — et les enjeux de stress hydrique, de chaleur et de résilience locale.",
        coordinators: ["Mohamed Ait Hassou"],
      },
      {
        title: "Transition numérique, innovation et société",
        description:
          "Étudier les effets du numérique sur les pratiques sociales, l’université, l’éducation et l’accès aux services.",
        objectives: [
          "Cartographier la fracture numérique et identifier les publics ou territoires moins bien desservis.",
          "Étudier les effets de la transition numérique et de l’innovation sur l’enseignement, l’apprentissage et les compétences.",
          "Expérimenter avec les acteurs des projets pilotes d’inclusion numérique et en évaluer les effets.",
        ],
        problematic:
          "La fiche met en avant la fracture numérique, l’évolution des compétences et des emplois, ainsi que les questions éthiques et les transformations des pratiques universitaires.",
        coordinators: ["Souad Osikoum", "Mohamed Yacine AABBAR"],
      },
    ],
    researcherNote:
      "La fiche publique affiche 34 profils; statuts et affiliations sont repris ci-dessous.",
    researchers: [
      { name: "Fatima Sahame", affiliation: "FLSH · Langue, Communication, Pédagogie et Valeurs", status: "PERMANENT" },
      { name: "Abdelaziz Yahyaoui", affiliation: "FLSH · Équipe de recherche : Gestion Régionale et Développement Territorial (GRDT)", status: "PERMANENT" },
      { name: "Abdelghani BAQASSE", affiliation: "FLSH · Équipe de recherche : Gestion Régionale et Développement Territorial (GRDT)", status: "PERMANENT" },
      { name: "SAID AZZIOUI", affiliation: "FLSH · Équipe de recherche : Gestion Régionale et Développement Territorial (GRDT)", status: "PERMANENT" },
      { name: "Eugenio Zito", affiliation: "Università degli Studi di Napoli Federico II, Italie", status: "ASSOCIÉ" },
      { name: "Hanane ESSAYDI", affiliation: "FLSH", status: "PERMANENT" },
      { name: "Mohamed MOUSKITE", affiliation: "Université Ibn Zohr · Laboratoire de recherche Le Maroc dans l'Afrique : Histoire, Mémoire et Contexte international", status: "ASSOCIÉ" },
      { name: "Fatima Ezzahra El Abbassi", affiliation: "FST", status: "PERMANENT" },
      { name: "Laila Sadouk", affiliation: "FST · Langues et humanités", status: "PERMANENT" },
      { name: "Lalla Khadija Alaoui Yousfi", affiliation: "FLSH · LIMPACT", status: "PERMANENT" },
      { name: "Laila Khatef", affiliation: "FLSH · Langue, Communication, Pédagogie et Valeurs", status: "PERMANENT" },
      { name: "ZAHRA El AOURI", affiliation: "FLSH · Langue, Communication, Pédagogie et Valeurs", status: "PERMANENT" },
      { name: "Doha SAHRAOUI", affiliation: "FSJES · Management des organisations et droit des entreprises", status: "PERMANENT" },
      { name: "Fatima Ezzahra BENKHALOUQ", affiliation: "FLAM · Tourisme, culture et patrimoine", status: "PERMANENT" },
      { name: "Wahiba MOUBCHIR", affiliation: "ENS · Études sur les Ressources, Mobilité et Attractivité", status: "PERMANENT" },
      { name: "youssef ZEGAR", affiliation: "FLSH · Sciences sociales et transformations sociétales", status: "PERMANENT" },
      { name: "Mohamed Yacine AABBAR", affiliation: "FLSH · Sciences sociales et transformations sociétales", status: "PERMANENT" },
      { name: "zakaria IBRAHIMI", affiliation: "FLSH · Géomorphologie, Environnement & Société", status: "PERMANENT" },
      { name: "Mouloud AMGHAR", affiliation: "FLSH · Géomorphologie, Environnement & Société", status: "PERMANENT" },
      { name: "Abdssamia BOUJIDI", affiliation: "FLSH · Philosophie : Pratiques Critique", status: "PERMANENT" },
      { name: "Ahmed EZ-ZAHED", affiliation: "FLSH · Philosophie : Pratiques Critique", status: "PERMANENT" },
      { name: "Khadija BOUZAACHANE", affiliation: "FST · Ingénierie Informatique et Systèmes", status: "PERMANENT" },
      { name: "Moulay Hassan EL OUAFA", affiliation: "FLSH · Philosophie : pratiques critique", status: "PERMANENT" },
      { name: "Samia Berrada Hmima", affiliation: "FST · Géoressources, Géoenvironnement et Génie civil", status: "PERMANENT" },
      { name: "Halima Tahiri", affiliation: "FLSH", status: "PERMANENT" },
      { name: "Monia Alazali", affiliation: "Faculté Polydisciplinaire de Safi", status: "PERMANENT" },
      { name: "Jabrane AMAGHOUSS", affiliation: "FSJES", status: "PERMANENT" },
      { name: "Lahcenn Ait Daoud", affiliation: "FSJES", status: "PERMANENT" },
      { name: "Mohamed EZZAHOU", affiliation: "OFPPT Laâyoune", status: "ASSOCIÉ" },
      { name: "Noureddine ERRASSAA", affiliation: "Centre Hospitalier Mohamed VI Marrakech", status: "ASSOCIÉ" },
      { name: "Abdelmoula Aalioua", affiliation: "FSJES · Innovation, responsabilité et développement Durable", status: "PERMANENT" },
      { name: "Abdellah ABOUGRAZNI", affiliation: "Centre Régional des Métiers de l'Éducation et de la Formation · Éducation et didactique", status: "ASSOCIÉ" },
      { name: "Aomar IBOURK", affiliation: "FSJES", status: "PERMANENT" },
      { name: "Mohsine KHARZOUNI", affiliation: "École Normale Supérieure · Laboratoire interdisciplinaire de Recherche en Didactique Éducation et Formation (ENS)", status: "PERMANENT" },
    ],
    doctoralStudentNote:
      "La fiche affiche 0 doctorant et précise que cette rubrique n’a pas encore été renseignée.",
    scientificProduction:
      "La fiche indique que les publications, projets de recherche, brevets et thèses soutenues ont vocation à être synchronisés depuis UcaRech; cette alimentation automatique n’est pas encore disponible sur le portail.",
    competencies: {
      domains: [
        "Évaluation des politiques sociales (éducation, santé, emploi, aménagement du territoire)",
        "Mise en place de dispositifs d’observation statistique territorialisés",
        "Conception et conduite d’études de terrain en sociologie, anthropologie et économie",
        "Études d’aménagement du territoire et d’urbanisme",
        "Études d’impacts environnementaux et socio-économiques",
      ],
      scientificSkills: [
        "Modélisation statistique",
        "Études qualitatives",
        "Évaluation de systèmes de management environnemental",
      ],
      knowHow: [
        "Techniques de planification participative",
        "Techniques statistiques",
        "Techniques ethnographiques",
      ],
      services: [
        "Accompagnement à l’élaboration de plans territoriaux de développement",
        "Diagnostics territoriaux",
        "Renforcement des capacités d’institutions privées et publiques",
        "Montage et évaluation de projets de développement",
        "Formation de formateurs en sciences du territoire et en sciences de l’éducation",
      ],
    },
    partnerships: {
      academic: ["L’académie"],
      socioEconomic:
        "Cette rubrique n’a pas encore été renseignée sur la fiche consultée.",
      networks:
        "Cette rubrique n’a pas encore été renseignée sur la fiche consultée.",
    },
    news: "Aucune actualité n’a encore été publiée pour ce centre.",
    projects: [
      {
        title: "Habiter les transitions",
        description:
          "Exemple démo · Une lecture multi-échelle des changements vécus dans les territoires.",
      },
      {
        title: "Cartes sensibles du quotidien",
        description:
          "Exemple démo · Croiser récits, parcours et représentations pour comprendre les lieux.",
      },
    ],
  },
];

export type DemoStory = {
  slug: string;
  category: "IA" | "Territoires" | "Regards croisés";
  title: string;
  summary: string;
  body: string[];
  centerSlug: string;
  image?: {
    slot: string;
    src: string;
    alt: string;
  };
};

export const demoStories: DemoStory[] = [
  {
    slug: "donnees-et-terrain",
    category: "Regards croisés",
    title: "Quand la donnée rencontre l’enquête de terrain",
    summary:
      "Une invitation à faire dialoguer outils numériques, récits et observation pour mieux lire les transformations contemporaines.",
    body: [
      "Cet article est un exemple éditorial destiné à illustrer le futur carnet de recherche. Il propose une question de départ : que gagne-t-on à faire dialoguer les outils de traitement des données avec les savoirs construits au plus près du terrain ?",
      "Une telle approche invite à documenter les choix méthodologiques, à rendre visibles les limites des données et à ouvrir les résultats à plusieurs regards. Les exemples de projets présentés ici sont fictifs et ne décrivent pas des travaux attestés de l’établissement.",
    ],
    centerSlug: "d2t-m",
    image: {
      slot: "actualites.regards-croises",
      src: "/assets/slots/actualites.regards-croises.webp",
      alt: "Illustration photographique d’un échange universitaire autour de documents et de cartes",
    },
  },
  {
    slug: "ia-plus-lisible",
    category: "IA",
    title: "Rendre l’intelligence artificielle plus lisible",
    summary:
      "Comprendre une décision algorithmique commence par poser les bonnes questions sur les données, les méthodes et leurs usages.",
    body: [
      "Ce contenu de démonstration ouvre une réflexion autour de l’explicabilité : comment présenter les résultats d’un système sans masquer les incertitudes qui les accompagnent ?",
      "La maquette suggère un espace où les méthodes, les hypothèses et les limites d’un projet pourraient être expliquées dans un langage accessible. Le thème est indicatif et ne correspond pas à une publication réelle.",
    ],
    centerSlug: "intelligence-artificielle",
  },
  {
    slug: "territoires-en-transition",
    category: "Territoires",
    title: "Lire les territoires en transition",
    summary:
      "Les changements s’observent à plusieurs échelles : dans les lieux, les pratiques quotidiennes et les trajectoires collectives.",
    body: [
      "Cet exemple démo imagine un carnet de terrain qui relie les évolutions d’un espace aux expériences de celles et ceux qui l’habitent.",
      "Cartes, récits et observations peuvent se compléter pour décrire les transformations sans réduire un territoire à un seul indicateur. Le texte et le projet évoqués sont fictifs et servent uniquement à présenter le potentiel éditorial du portail.",
    ],
    centerSlug: "d2t-m",
  },
];

export const demoCategories = [
  "Tout",
  "IA",
  "Territoires",
  "Regards croisés",
] as const;
