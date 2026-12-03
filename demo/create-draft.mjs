import { readFileSync } from "node:fs";

const variables = new URL("../.env", import.meta.url);
const env = Object.fromEntries(readFileSync(variables, "utf8").split(/\r?\n/).flatMap((line) => {
  const match = /^([A-Z_]+)=(.*)$/.exec(line);
  return match ? [[match[1], match[2].trim()]] : [];
}));
if (!env.UCA_ADMIN_PASSWORD) throw new Error("Exécutez ./setup.ps1 -Demo au préalable.");
const port = Number(process.env.UCA_PORT || env.UCA_PORT || 3200);
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("UCA_PORT invalide.");
const base = "http://127.0.0.1:" + port + "/api";
const slug = "observatoire-des-oasis-et-de-leau-demo";
const nom = "Observatoire des oasis et de l’eau — Démo";

async function request(path, { method = "GET", json, form, token, status = 200 } = {}) {
  const headers = { Accept: "application/json" };
  if (token) headers.Authorization = "Bearer " + token;
  if (json !== undefined) headers["Content-Type"] = "application/json";
  const response = await fetch(base + path, { method, headers, body: form ?? (json === undefined ? undefined : JSON.stringify(json)) });
  if (response.status !== status) throw new Error(method + " " + path + " returned HTTP " + response.status);
  return response.json();
}

const { token } = await request("/auth/login", { method: "POST", json: {
  email: "admin.demo@uca.ac.ma",
  password: env.UCA_ADMIN_PASSWORD,
} });
try {
  const existing = (await request("/admin/centres", { token })).data.find((centre) => centre.slug === slug);
  if (existing && !process.argv.includes("--resume")) {
    console.log("Fiche de démonstration existante : " + base.replace(/\/api$/, "") + "/espace-centre/" + existing.id);
    process.exitCode = 0;
  } else {
    const responsable = (await request("/admin/users", { token })).data.find((user) =>
      user.email === "responsable.demo@uca.ac.ma" && user.role === "responsable"
    );
    const centre = existing ?? (await request("/admin/centres", { method: "POST", token, status: 201, json: {
      nom, slug, acronyme: "OOE", accent: "sand", est_visible: false, responsable_ids: responsable ? [responsable.id] : [],
    } })).data;
    const fiche = "/espace/centres/" + centre.id;
    const put = (path, json) => request(fiche + path, { method: "PUT", token, json });
    const create = (path, json) => request(fiche + path, { method: "POST", token, json, status: 201 });
    let saved = (await request(fiche, { token })).data;
    if (saved.statut !== "brouillon" || saved.est_publie || saved.est_visible) {
      throw new Error("La fiche de démonstration doit être un brouillon privé.");
    }
    await put('/identite',{
      descripteur:'Eau · agroécologie · savoirs oasiens',
      resume:'Centre fictif consacré à la résilience des oasis. Il associe hydrologie, agronomie et sciences sociales pour étudier le partage de l’eau et tester des pratiques d’adaptation.',
      image_alt:'Illustration d’une équipe de recherche échangeant autour d’une table de travail.',
      mots_cles:['oasis','eau','agroécologie','adaptation climatique','cartographie participative']
    });
    if (!saved.image_url) {
      const image=new FormData();
      image.set('image',new Blob([readFileSync(new URL("../frontend/apps/client/public/assets/slots/home.hero.webp", import.meta.url))],{type:'image/webp'}),'equipe-oasis-demo.webp');
      await request(fiche+'/image',{method:'POST',token,form:image});
    }
    await put('/presentation',{
      nom,
      presentation_breve:'L’Observatoire des oasis et de l’eau est un centre de démonstration entièrement fictif. Ses équipes étudient les effets de la rareté de l’eau sur les cultures, les sols et l’organisation collective dans trois oasis imaginaires du sud marocain. Les campagnes de terrain associent mesures simples et échanges avec les habitantes et habitants, afin de confronter les données aux usages quotidiens.',
      domaine_scientifique:'Le centre croise l’hydrologie des milieux arides, l’agroécologie, la géographie et les sciences sociales. Les mesures de débit et d’humidité sont rapprochées de cartes des réseaux d’irrigation, d’observations agricoles et d’entretiens structurés. Les équipes partagent un même protocole pour comparer leurs résultats.',
      ambition_scientifique:'L’objectif est de comprendre à quelles conditions les systèmes d’irrigation restent fiables pendant les périodes de sécheresse. Le programme suit les tours d’eau, la recharge et la performance de parcelles expérimentales, puis simule des scénarios d’adaptation. Les résultats sont examinés à chaque saison pour distinguer les observations ponctuelles des tendances durables.',
      valeur_ajoutee:'Le centre réunit dans une même campagne des compétences habituellement dispersées. Une équipe mesure l’eau disponible, une autre suit les pratiques agronomiques, et une troisième documente les décisions collectives. Une grille commune permet de relier chaque mesure à une parcelle, une date et un contexte, puis de restituer les résultats sous une forme lisible.',
      contribution_universite_territoire:'Le programme propose des stages de terrain, des projets de master et des sujets de thèse autour de jeux de données documentés. Les équipes prévoient également des ateliers de restitution dans les villages pilotes fictifs. Des fiches pratiques sur les capteurs, les relevés et les limites des résultats pourront être utilisées en formation.'
    });
    const axeInputs=[
      {intitule:'Hydrologie et irrigation',objectifs:'Suivre les débits et l’humidité des sols.\nComparer les calendriers d’irrigation.',problematiques:'Variabilité saisonnière des ressources.\nPertes dans les canaux de distribution.',
        coordinateurs:[{prenom:'Leïla',nom:'Aïn-Sable',grade:'Professeure',etablissement:'Institut fictif des milieux arides',expertise:'Hydrologie et bilan hydrique'}]},
      {intitule:'Agroécologie et gouvernance locale',objectifs:'Évaluer le paillage et les cultures associées.\nDocumenter les règles locales de partage de l’eau.',problematiques:'Adaptation des cultures aux sécheresses.\nCoordination des usages agricoles.',
        coordinateurs:[{prenom:'Sami',nom:'Palmeraie',grade:'Maître de conférences',etablissement:'École fictive des territoires oasiens',expertise:'Agroécologie et enquêtes de terrain'}]}
    ];
    for (const item of axeInputs) {
      if (!saved.axes.some(x=>x.intitule===item.intitule)) saved=(await create('/axes',item)).data;
    }
    const [hydro,agro]=axeInputs.map(item=>saved.axes.find(x=>x.intitule===item.intitule).id);
    const members=[
      {prenom:'Leïla',nom:'Aïn-Sable',grade:'Professeure',etablissement:'Institut fictif des milieux arides',laboratoire:'Laboratoire fictif des eaux et sols',statut:'permanent',email:'leila.ain-sable@example.org',axe_principal_id:hydro,axes_secondaires:[agro]},
      {prenom:'Sami',nom:'Palmeraie',grade:'Maître de conférences',etablissement:'École fictive des territoires oasiens',laboratoire:'Laboratoire fictif des pratiques agricoles',statut:'permanent',email:'sami.palmeraie@example.org',axe_principal_id:agro},
      {prenom:'Noura',nom:'Terral',grade:'Ingénieure de recherche',etablissement:'Atelier fictif de cartographie',laboratoire:'Cellule fictive des données oasiennes',statut:'associe',email:'noura.terral@example.org',axe_principal_id:hydro}
    ];
    for (const item of members) {
      if (!saved.membres.some(x=>x.email===item.email)) saved=(await create('/membres',item)).data;
    }
    const doctorants=[
      {prenom:'Amine',nom:'Tissir-Démo',sujet_these:'Suivi de l’humidité des sols par des capteurs à faible coût',date_premiere_inscription:'2025-10-01',directeur_these:'Leïla Aïn-Sable',etablissement_inscription:'Institut fictif des milieux arides',laboratoire:'Laboratoire fictif des eaux et sols'},
      {prenom:'Yasmine',nom:'Alizé-Démo',sujet_these:'Partage de l’eau et adaptation des exploitations lors des saisons sèches',date_premiere_inscription:'2024-10-01',directeur_these:'Sami Palmeraie',co_directeur_these:'Leïla Aïn-Sable',etablissement_inscription:'École fictive des territoires oasiens',laboratoire:'Laboratoire fictif des pratiques agricoles'}
    ];
    for (const item of doctorants) {
      if (!saved.doctorants.some(x=>x.nom===item.nom)) saved=(await create('/doctorants',item)).data;
    }
    await put('/competences',{
      domaines_expertise:'Hydrologie des zones arides\nAgroécologie oasienne\nGouvernance de l’eau',
      competences_scientifiques:'Bilans hydriques\nCartographie participative\nAnalyse d’entretiens',
      savoir_faire:'Installation et étalonnage de capteurs\nSuivi de parcelles comparatives',
      services_prestations:'Ateliers de lecture des données\nAppui méthodologique aux diagnostics d’irrigation'
    });
    await put('/partenariats',{partenariats:[
      {type:'academiques',contenu:'Institut fictif des milieux arides — protocoles de terrain et encadrement doctoral.'},
      {type:'socio_economiques',contenu:'Coopérative fictive des Jardins de Tazir — mise à disposition de parcelles pilotes.'},
      {type:'reseaux_consortiums',contenu:'Réseau fictif des oasis sentinelles — échange de méthodes et d’indicateurs.'}
    ]});
    await request(fiche+'/rapport',{method:'POST',token,json:{
      rapport_titre:'Rapport d’activité 2025–2026 — exemple fictif',
      rapport_description:'Bilan simulé de la première campagne : trois oasis pilotes, douze points de suivi hydrique et six parcelles expérimentales. Le rapport présente le protocole de mesure, les limites des données et le calendrier prévu pour la deuxième campagne.'
    }});
    const annonces=(await request(fiche+'/annonces',{token})).data;
    if (!annonces.length) {
      await create('/annonces',{type:'seminaires',titre:'Cartographier les tours d’eau — séminaire fictif',
        resume:'Séminaire de démonstration sur la cartographie des réseaux d’irrigation.',
        description:'Exemple de programme : présentation du protocole, lecture de cartes de terrain et échange autour des limites des relevés.',
        lieu:'Salle fictive Atlas',statut:'brouillon'});
    }

    await put("/projet-federateur", {
      projet_federateur: "Atlas des oasis : le projet fédérateur suit trois oasis fictives pendant deux saisons pour comprendre comment elles adaptent leurs usages de l’eau lors des périodes sèches. Les hydrologues relèvent les débits et l’humidité des sols. Les agronomes comparent les résultats de parcelles avec et sans paillage. L’équipe de sciences sociales documente les tours d’eau et les décisions collectives. Une carte commune relie ces observations aux parcelles et aux dates de mesure. Chaque saison se termine par un atelier de restitution et par une note qui décrit les résultats, leurs limites et les prochaines mesures à réaliser.",
    });
    if (!saved.logo) {
      const form = new FormData();
      form.set("logo", new Blob([readFileSync(new URL("./logo-oasis-demo.png", import.meta.url))], { type: "image/png" }), "logo-oasis-demo.png");
      form.set("accent_actif", "1");
      await request(fiche + "/logo", { method: "POST", token, form });
    }
    if (!saved.video_intro) {
      const form = new FormData();
      form.set("video", new Blob([readFileSync(new URL("./presentation-oasis-demo.webm", import.meta.url))], { type: "video/webm" }), "presentation-oasis-demo.webm");
      form.set("transcription", "Cartons à l’écran : Observatoire des oasis et de l’eau. Hydrologie, agroécologie et territoires. Atlas des oasis : trois oasis fictives suivies pendant deux saisons. Mesurer, comparer, partager les résultats sur les débits, les sols et les pratiques d’irrigation.");
      await request(fiche + "/video", { method: "POST", token, form });
    }
    const preview = await request(fiche + "/apercu", { token });
    if (!preview.completude.peut_soumettre || !preview.data.logo || !preview.data.video_intro) {
      throw new Error("La fiche de démonstration est incomplète.");
    }
    await request("/centres/" + slug, { status: 404 });
    console.log("Brouillon privé créé : " + base.replace(/\/api$/, "") + "/espace-centre/" + centre.id);
  }
} finally {
  await request("/auth/logout", { method: "POST", token });
}
