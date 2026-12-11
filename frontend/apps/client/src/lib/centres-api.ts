import { laravelRequest } from "@/lib/api";
import { toPlainText } from "@/lib/rich-markdown";

/* ------------------------------------------------------------------ */
/* Types partagés                                                      */
/* ------------------------------------------------------------------ */

export type Accent = "clay" | "sand";
export type StatutCentre = "brouillon" | "soumis" | "en_revision" | "valide";
export type Role = "admin" | "responsable";
export type TypeAnnonce =
  | "scientifiques"
  | "seminaires"
  | "conferences"
  | "appels_projets"
  | "distinctions"
  | "evenements";
export type TypePartenariat = "academiques" | "socio_economiques" | "reseaux_consortiums";

export const TYPES_ANNONCE: Record<TypeAnnonce, string> = {
  scientifiques: "Actualités scientifiques",
  seminaires: "Séminaires",
  conferences: "Conférences",
  appels_projets: "Appels à projets",
  distinctions: "Distinctions",
  evenements: "Événements",
};

export const TYPES_PARTENARIAT: Record<TypePartenariat, string> = {
  academiques: "Partenaires académiques",
  socio_economiques: "Partenaires socio-économiques",
  reseaux_consortiums: "Réseaux et consortiums",
};

/** Status of a centre's fiche, as a sentence (badges in full, history). */
export const STATUTS_CENTRE: Record<StatutCentre, string> = {
  brouillon: "Brouillon",
  soumis: "En attente de validation",
  en_revision: "Modifications demandées",
  valide: "Validée et publiée",
};

/** The same statuses in one or two words (tables, filters). */
export const STATUTS_CENTRE_COURTS: Record<StatutCentre, string> = {
  brouillon: "Brouillon",
  soumis: "En validation",
  en_revision: "À corriger",
  valide: "Publiée",
};

export type Statistiques = {
  chercheurs: number;
  chercheurs_permanents?: number;
  doctorants: number;
  axes: number;
};

export type CentreResume = {
  id: number;
  slug: string;
  nom: string;
  acronyme: string | null;
  descripteur: string | null;
  resume: string | null;
  image_url: string | null;
  image_alt: string | null;
  accent: Accent;
  mots_cles: string[];
  axes?: string[];
  statistiques?: Statistiques | null;
};

export type Personne = {
  nom: string;
  prenom: string;
  grade?: string | null;
  etablissement?: string | null;
  expertise?: string | null;
};

export type AnnoncePublique = {
  id: number;
  slug: string;
  type: TypeAnnonce;
  type_label: string;
  titre: string;
  resume: string | null;
  description: string | null;
  photo_url: string | null;
  photo_alt: string | null;
  date_evenement: string | null;
  lieu: string | null;
  lien_externe: string | null;
  publie_at: string | null;
  centre: { slug: string; nom: string; acronyme: string | null } | null;
};

/** brouillon → en_attente (sent to the administration) → publie, or refusee with a reason. */
export type StatutAnnonce = "brouillon" | "en_attente" | "publie" | "refusee";

export type AnnonceGestion = AnnoncePublique & {
  statut: StatutAnnonce;
  masquee: boolean;
  motif_refus: string | null;
  soumise_at: string | null;
  validee_at: string | null;
  auteur: string | null;
  created_at: string | null;
  updated_at: string | null;
};

export type VideoIntro = { url: string; transcription: string | null };
export type LogoCentre = { url: string; couleur: string | null; accent_actif: boolean };
/** The centre's director, from the University's list; `prenom` is null when only the full name is known. */
export type Directeur = { prenom: string | null; nom: string; etablissement: string | null };

export type CentrePublic = Omit<CentreResume, "axes"> & {
  video_intro?: VideoIntro | null;
  logo?: LogoCentre | null;
  presentation: {
    presentation_breve: string | null;
    domaine_scientifique: string | null;
    ambition_scientifique: string | null;
    valeur_ajoutee: string | null;
    contribution_universite_territoire: string | null;
  };
  projet_federateur: string | null;
  direction?: Directeur[];
  portrait_direction?: { url: string } | null;
  gouvernance: (Personne & { axe: string })[];
  axes: {
    id: number;
    intitule: string;
    objectifs: string[];
    problematiques: string[];
    coordinateurs: Personne[];
    membres: string[];
  }[];
  membres: {
    nom: string;
    prenom: string;
    grade: string | null;
    etablissement: string;
    laboratoire: string | null;
    statut: "permanent" | "associe";
    open_research_url: string | null;
    axe_principal: string | null;
    photo_url?: string | null;
  }[];
  doctorants: {
    nom: string;
    prenom: string;
    sujet_these: string | null;
    annee_premiere_inscription: string | null;
    directeur_these: string | null;
    co_directeur_these: string | null;
    etablissement_inscription: string | null;
    laboratoire: string | null;
    photo_url?: string | null;
  }[];
  competences: {
    domaines_expertise: string[];
    competences_scientifiques: string[];
    savoir_faire: string[];
    services_prestations: string[];
  };
  partenariats: Record<TypePartenariat, string[]>;
  rapport: { titre: string | null; description: string | null; fichier_url: string | null };
  statistiques: Statistiques;
  publie_at: string | null;
  annonces: AnnoncePublique[];
};

export type GlobalStats = {
  centres: number;
  chercheurs: number;
  doctorants: number;
  axes: number;
  annonces: number;
};

/* ------------------------------------------------------------------ */
/* Site public                                                         */
/* ------------------------------------------------------------------ */

export const publicApi = {
  centres: () =>
    laravelRequest<{ data: CentreResume[]; statistiques: GlobalStats }>("/centres"),
  centre: (slug: string) => laravelRequest<{ data: CentrePublic }>(`/centres/${encodeURIComponent(slug)}`),
  annonces: (params: { type?: string; centre?: string; q?: string; page?: number; per_page?: number } = {}) =>
    laravelRequest<{
      data: AnnoncePublique[];
      meta: { current_page: number; last_page: number; total: number };
      types: Record<TypeAnnonce, string>;
    }>("/annonces", { query: params }),
  annonce: (slug: string) => laravelRequest<{ data: AnnoncePublique }>(`/annonces/${encodeURIComponent(slug)}`),
};

/* ------------------------------------------------------------------ */
/* Authentification                                                    */
/* ------------------------------------------------------------------ */

export type CurrentUser = {
  id: number;
  name: string;
  email: string;
  telephone: string | null;
  role: Role;
  is_active: boolean;
  etat: "actif" | "invitation_en_attente" | "desactive";
  invitation_sent_at: string | null;
  password_set_at: string | null;
  last_login_at: string | null;
  created_at: string | null;
  centres: { id: number; slug: string; nom: string; acronyme: string | null; statut: StatutCentre }[];
};

export const authApi = {
  login: (email: string, password: string) =>
    laravelRequest<{ token: string; user: CurrentUser }>("/auth/login", {
      method: "POST",
      json: { email, password },
    }),
  me: () => laravelRequest<{ user: CurrentUser }>("/auth/me"),
  logout: () => laravelRequest<{ message: string }>("/auth/logout", { method: "POST" }),
  forgot: (email: string) =>
    laravelRequest<{ message: string }>("/auth/forgot-password", { method: "POST", json: { email } }),
  checkToken: (token: string, email: string) =>
    laravelRequest<{ valide: boolean; name: string | null; type: "invitation" | "reinitialisation" }>(
      "/auth/check-token",
      { method: "POST", json: { token, email } },
    ),
  reset: (payload: { token: string; email: string; password: string; password_confirmation: string }) =>
    laravelRequest<{ message: string }>("/auth/reset-password", { method: "POST", json: payload }),
  changePassword: (payload: { current_password: string; password: string; password_confirmation: string }) =>
    laravelRequest<{ message: string }>("/auth/password", { method: "PUT", json: payload }),
};

/* ------------------------------------------------------------------ */
/* Espace centre (responsable + admin)                                 */
/* ------------------------------------------------------------------ */

export type Coordinateur = Personne & { id?: number };

export type AxeEdition = {
  id: number;
  intitule: string;
  objectifs: string | null;
  problematiques: string | null;
  ordre: number;
  coordinateurs: Coordinateur[];
};

export type MembreEdition = {
  id: number;
  nom: string;
  prenom: string;
  grade: string | null;
  etablissement: string;
  laboratoire: string | null;
  statut: "permanent" | "associe";
  email: string | null;
  open_research_url: string | null;
  cv_url: string | null;
  photo_url?: string | null;
  axe_principal_id: number | null;
  axes_secondaires: number[];
};

export type DoctorantEdition = {
  id: number;
  nom: string;
  prenom: string;
  sujet_these: string | null;
  date_premiere_inscription: string | null;
  directeur_these: string | null;
  co_directeur_these: string | null;
  etablissement_inscription: string | null;
  laboratoire: string | null;
  photo_url?: string | null;
};

export type SectionEnregistree = "general" | "presentation" | "projet" | "competences" | "partenariats" | "rapport";

export type CentreEdition = {
  id: number;
  slug: string;
  nom: string;
  acronyme: string | null;
  descripteur: string | null;
  resume: string | null;
  image_url: string | null;
  image_alt: string | null;
  video_intro?: VideoIntro | null;
  logo?: LogoCentre | null;
  direction?: Directeur[];
  portrait_direction?: { url: string } | null;
  accent: Accent;
  mots_cles: string[];
  est_visible: boolean;
  ordre: number;
  statut: StatutCentre;
  soumis_at: string | null;
  valide_at: string | null;
  publie_at: string | null;
  est_publie: boolean;
  modifiable: boolean;
  revisions: Record<SectionEnregistree, string>;
  presentation: CentrePublic["presentation"];
  projet_federateur: string | null;
  axes: AxeEdition[];
  membres: MembreEdition[];
  doctorants: DoctorantEdition[];
  competences: {
    domaines_expertise: string | null;
    competences_scientifiques: string | null;
    savoir_faire: string | null;
    services_prestations: string | null;
  };
  partenariats: { id: number; type: TypePartenariat; contenu: string; ordre: number }[];
  rapport: { titre: string | null; description: string | null; fichier_url: string | null };
  responsables: { id: number; name: string; email: string }[];
  commentaires: { id: number; statut: StatutCentre; commentaire: string | null; auteur: string | null; date: string | null }[];
  completude: {
    sections: Record<string, boolean>;
    champs_presentation_manquants: (keyof CentrePublic["presentation"])[];
    obligatoires_manquantes: string[];
    peut_soumettre: boolean;
  };
  version_publiee?: CentrePublic | null;
};

export type CentreListeEspace = CentreResume & {
  statut: StatutCentre;
  est_publie: boolean;
  modifiable: boolean;
  compteurs: { annonces: number; axes: number; membres: number; doctorants: number };
};

type FicheResponse = { message?: string; data: CentreEdition };

export const espaceApi = {
  /** miens: only the centres the person manages (an administrator otherwise sees them all). */
  centres: (miens = false) =>
    laravelRequest<{ data: CentreListeEspace[] }>(miens ? "/espace/centres?miens=1" : "/espace/centres"),
  centre: (id: number) => laravelRequest<FicheResponse>(`/espace/centres/${id}`),
  apercu: (id: number, signal?: AbortSignal) => laravelRequest<{
    data: CentrePublic;
    revision: string;
    completude: CentreEdition["completude"];
    visible: boolean;
    modifiable: boolean;
  }>(`/espace/centres/${id}/apercu`, { signal }),

  identite: (id: number, json: Partial<Pick<CentreEdition, "nom" | "descripteur" | "resume" | "image_alt" | "mots_cles">>, revision?: string) =>
    laravelRequest<FicheResponse>(`/espace/centres/${id}/identite`, { method: "PUT", json, revision }),
  image: (id: number, form: FormData, revision?: string) =>
    laravelRequest<FicheResponse>(`/espace/centres/${id}/image`, { method: "POST", form, revision }),
  videoIntro: (id: number, form: FormData, revision: string) =>
    laravelRequest<FicheResponse>(`/espace/centres/${id}/video`, { method: "POST", form, revision }),
  supprimerVideoIntro: (id: number, revision: string) =>
    laravelRequest<FicheResponse>(`/espace/centres/${id}/video`, { method: "DELETE", revision }),
  logo: (id: number, form: FormData, revision: string) =>
    laravelRequest<FicheResponse>(`/espace/centres/${id}/logo`, { method: "POST", form, revision }),
  supprimerLogo: (id: number, revision: string) =>
    laravelRequest<FicheResponse>(`/espace/centres/${id}/logo`, { method: "DELETE", revision }),
  portrait: (id: number, form: FormData, revision: string) =>
    laravelRequest<FicheResponse>(`/espace/centres/${id}/portrait`, { method: "POST", form, revision }),
  supprimerPortrait: (id: number, revision: string) =>
    laravelRequest<FicheResponse>(`/espace/centres/${id}/portrait`, { method: "DELETE", revision }),
  presentation: (id: number, json: Record<string, string | null>, revision?: string) =>
    laravelRequest<FicheResponse>(`/espace/centres/${id}/presentation`, { method: "PUT", json, revision }),
  projetFederateur: (id: number, projet_federateur: string, revision?: string) =>
    laravelRequest<FicheResponse>(`/espace/centres/${id}/projet-federateur`, {
      method: "PUT",
      json: { projet_federateur },
      revision,
    }),
  competences: (id: number, json: Record<string, string | null>, revision?: string) =>
    laravelRequest<FicheResponse>(`/espace/centres/${id}/competences`, { method: "PUT", json, revision }),
  partenariats: (id: number, partenariats: { type: TypePartenariat; contenu: string }[], revision?: string) =>
    laravelRequest<FicheResponse>(`/espace/centres/${id}/partenariats`, { method: "PUT", json: { partenariats }, revision }),
  rapport: (id: number, form: FormData, revision?: string) =>
    laravelRequest<FicheResponse>(`/espace/centres/${id}/rapport`, { method: "POST", form, revision }),
  soumettre: (id: number, revision: string) =>
    laravelRequest<FicheResponse>(`/espace/centres/${id}/soumettre`, { method: "POST", revision }),
  reouvrir: (id: number) => laravelRequest<FicheResponse>(`/espace/centres/${id}/reouvrir`, { method: "POST" }),

  creerAxe: (id: number, json: unknown) =>
    laravelRequest<FicheResponse>(`/espace/centres/${id}/axes`, { method: "POST", json }),
  modifierAxe: (axeId: number, json: unknown) =>
    laravelRequest<FicheResponse>(`/espace/axes/${axeId}`, { method: "PUT", json }),
  supprimerAxe: (axeId: number) => laravelRequest<FicheResponse>(`/espace/axes/${axeId}`, { method: "DELETE" }),

  creerMembre: (id: number, form: FormData) =>
    laravelRequest<FicheResponse>(`/espace/centres/${id}/membres`, { method: "POST", form }),
  modifierMembre: (membreId: number, form: FormData) =>
    laravelRequest<FicheResponse>(`/espace/membres/${membreId}`, { method: "POST", form }),
  supprimerMembre: (membreId: number) =>
    laravelRequest<FicheResponse>(`/espace/membres/${membreId}`, { method: "DELETE" }),

  creerDoctorant: (id: number, form: FormData) =>
    laravelRequest<FicheResponse>(`/espace/centres/${id}/doctorants`, { method: "POST", form }),
  modifierDoctorant: (docId: number, form: FormData) =>
    laravelRequest<FicheResponse>(`/espace/doctorants/${docId}`, { method: "POST", form }),
  supprimerDoctorant: (docId: number) =>
    laravelRequest<FicheResponse>(`/espace/doctorants/${docId}`, { method: "DELETE" }),

  annonces: (id: number) =>
    laravelRequest<{ data: AnnonceGestion[]; types: Record<TypeAnnonce, string> }>(`/espace/centres/${id}/annonces`),
  creerAnnonce: (id: number, form: FormData) =>
    laravelRequest<{ message: string; data: AnnonceGestion }>(`/espace/centres/${id}/annonces`, {
      method: "POST",
      form,
    }),
  modifierAnnonce: (annonceId: number, form: FormData) =>
    laravelRequest<{ message: string; data: AnnonceGestion }>(`/espace/annonces/${annonceId}`, {
      method: "POST",
      form,
    }),
  supprimerAnnonce: (annonceId: number) =>
    laravelRequest<{ message: string }>(`/espace/annonces/${annonceId}`, { method: "DELETE" }),
};

/* ------------------------------------------------------------------ */
/* Administration                                                      */
/* ------------------------------------------------------------------ */

export type CentreListeAdmin = CentreResume & {
  statut: StatutCentre;
  soumis_at: string | null;
  publie_at: string | null;
  est_publie: boolean;
  est_visible: boolean;
  ordre: number;
  responsables: { id: number; name: string; email: string }[];
  compteurs: { annonces: number; axes: number; membres: number; doctorants: number };
};

export type Dashboard = {
  centres: { total: number; publies: number; par_statut: Record<StatutCentre, number> };
  comptes: { admins: number; responsables: number; invitations_en_attente: number };
  annonces: { publiees: number; brouillons: number; en_attente: number };
  chercheurs: number;
  doctorants: number;
  a_valider: { id: number; nom: string; acronyme: string | null; soumis_at: string | null }[];
};

export type CentrePayload = {
  nom?: string;
  slug?: string | null;
  acronyme?: string | null;
  descripteur?: string | null;
  resume?: string | null;
  image_alt?: string | null;
  accent?: Accent;
  mots_cles?: string[];
  est_visible?: boolean;
  ordre?: number;
  responsable_ids?: number[];
};

export type UserPayload = {
  name?: string;
  email?: string;
  telephone?: string | null;
  role?: Role;
  is_active?: boolean;
  centre_ids?: number[];
  /** On creation: false creates the account without sending anything. */
  envoyer_acces?: boolean;
};

export const adminApi = {
  dashboard: () => laravelRequest<Dashboard>("/admin/dashboard"),

  users: (params: { role?: Role; q?: string } = {}) =>
    laravelRequest<{ data: CurrentUser[] }>("/admin/users", { query: params }),
  createUser: (json: UserPayload) =>
    laravelRequest<{ message: string; data: CurrentUser }>("/admin/users", { method: "POST", json }),
  updateUser: (id: number, json: UserPayload) =>
    laravelRequest<{ message: string; data: CurrentUser }>(`/admin/users/${id}`, { method: "PUT", json }),
  deleteUser: (id: number) => laravelRequest<{ message: string }>(`/admin/users/${id}`, { method: "DELETE" }),
  envoyerAcces: (id: number) =>
    laravelRequest<{ message: string; data: CurrentUser }>(`/admin/users/${id}/acces`, { method: "POST" }),
  envoyerAccesGroupe: (userIds: number[]) =>
    laravelRequest<{ message: string; envoyes: string[]; echecs: string[]; ignores: string[] }>("/admin/users/acces", {
      method: "POST",
      json: { user_ids: userIds },
    }),

  centres: (params: { statut?: StatutCentre; q?: string } = {}) =>
    laravelRequest<{ data: CentreListeAdmin[] }>("/admin/centres", { query: params }),
  centre: (id: number) => laravelRequest<{ data: CentreEdition }>(`/admin/centres/${id}`),
  createCentre: (json: CentrePayload) =>
    laravelRequest<{ message: string; data: CentreEdition }>("/admin/centres", { method: "POST", json }),
  updateCentre: (id: number, json: CentrePayload) =>
    laravelRequest<{ message: string; data: CentreEdition }>(`/admin/centres/${id}`, { method: "PUT", json }),
  deleteCentre: (id: number) => laravelRequest<{ message: string }>(`/admin/centres/${id}`, { method: "DELETE" }),
  statut: (id: number, json: { statut: StatutCentre; commentaire?: string; notifier?: boolean }) =>
    laravelRequest<{ message: string; data: CentreEdition }>(`/admin/centres/${id}/statut`, { method: "PUT", json }),
  depublier: (id: number) =>
    laravelRequest<{ message: string; data: CentreEdition }>(`/admin/centres/${id}/depublier`, { method: "POST" }),

  annonces: (params: { centre_id?: number; statut?: string } = {}) =>
    laravelRequest<{ data: AnnonceGestion[]; types: Record<TypeAnnonce, string>; en_attente: number }>("/admin/annonces", {
      query: params,
    }),
  decisionAnnonce: (id: number, json: { decision: "valider" | "refuser"; motif?: string }) =>
    laravelRequest<{ message: string; data: AnnonceGestion }>(`/admin/annonces/${id}/decision`, {
      method: "PUT",
      json,
    }),
  visibiliteAnnonce: (id: number, masquee: boolean) =>
    laravelRequest<{ message: string; data: AnnonceGestion }>(`/admin/annonces/${id}/visibilite`, {
      method: "PUT",
      json: { masquee },
    }),

  liens: () => laravelRequest<LiensReponse>("/admin/liens"),
  creerLien: (json: LienPayload) => laravelRequest<LiensReponse & { message: string }>("/admin/liens", { method: "POST", json }),
  modifierLien: (id: number, json: LienPayload) =>
    laravelRequest<LiensReponse & { message: string }>(`/admin/liens/${id}`, { method: "PUT", json }),
  supprimerLien: (id: number) => laravelRequest<LiensReponse & { message: string }>(`/admin/liens/${id}`, { method: "DELETE" }),
  deplacerLien: (id: number, sens: "haut" | "bas") =>
    laravelRequest<LiensReponse & { message: string }>(`/admin/liens/${id}/deplacer`, { method: "POST", json: { sens } }),
  retablirLiens: () => laravelRequest<LiensReponse & { message: string }>("/admin/liens/principaux", { method: "POST" }),
};

/** A link on the admin « Liens » page: a page of the portal (a path) or another site. */
export type Lien = {
  id: number;
  rubrique: string;
  libelle: string;
  url: string;
  description: string | null;
  position: number;
  interne: boolean;
  principal: boolean;
};
export type LienPayload = Pick<Lien, "rubrique" | "libelle" | "url" | "description">;
export type LiensReponse = { data: Lien[]; rubriques: string[]; principaux_manquants: number };

/* ------------------------------------------------------------------ */
/* Utilitaires                                                         */
/* ------------------------------------------------------------------ */

export function formatDate(iso: string | null | undefined, withTime = false, locale = "fr-FR") {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString(locale, {
    day: "numeric",
    month: "long",
    year: "numeric",
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
  });
}

export function nomComplet(p: { prenom?: string | null; nom?: string | null }) {
  return [p.prenom, p.nom].filter(Boolean).join(" ");
}

/** Words of a text, formatting markers (##, **, - …) left out. */
export function compterMots(texte: string | null | undefined) {
  return toPlainText(texte).trim().split(/\s+/).filter(Boolean).length;
}

export function paragraphes(texte: string | null | undefined) {
  return (texte ?? "")
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
}
