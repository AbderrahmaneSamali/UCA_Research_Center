import { fireEvent, render, screen, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CentresAuthProvider } from "../../hooks/useCentresAuth";
import CenterDetailPage from "./CenterDetailPage";
import CentersPage from "./CentersPage";
import HomePage from "./HomePage";
import NewsPage from "./NewsPage";

/* Réponses simulées de l'API Laravel */
const resume = (slug: string, nom: string, acronyme: string, mots_cles: string[], axes: string[]) => ({
  id: slug.length,
  slug,
  nom,
  acronyme,
  descripteur: "Descripteur",
  resume: `Résumé ${nom}`,
  image_url: null,
  image_alt: null,
  accent: "clay",
  mots_cles,
  axes,
  statistiques: { chercheurs: 3, doctorants: 1, axes: axes.length },
});

const centres = [
  resume("intelligence-artificielle", "Intelligence artificielle", "IA", ["apprentissage automatique"], ["Vision & signal"]),
  resume("d2t-m", "Défis contemporains & territoires", "D2T-M", ["territoires"], ["Gouvernance et territoires"]),
];

const annonce = {
  id: 1,
  slug: "seminaire-ia",
  type: "seminaires",
  type_label: "Séminaires",
  titre: "Séminaire sur l’explicabilité",
  resume: "Une matinée d’échanges.",
  description: "Premier paragraphe.\n\nSecond paragraphe.",
  photo_url: null,
  photo_alt: null,
  date_evenement: "2026-12-15",
  lieu: "FSSM",
  lien_externe: null,
  publie_at: "2026-12-01T10:00:00+00:00",
  centre: { slug: "intelligence-artificielle", nom: "Intelligence artificielle", acronyme: "IA" },
};

const detail = {
  ...resume("d2t-m", "Défis contemporains & territoires", "D2T-M", ["territoires"], []),
  presentation: {
    presentation_breve: "Présentation du centre.",
    domaine_scientifique: "Domaine.",
    ambition_scientifique: "Ambition.",
    valeur_ajoutee: "Valeur.",
    contribution_universite_territoire: "Contribution.",
  },
  projet_federateur: "Projet fédérateur.",
  direction: [{ prenom: "Khadija", nom: "Zahi", etablissement: "Faculté des Lettres et des Sciences Humaines Marrakech" }],
  gouvernance: [{ nom: "Bougroum", prenom: "Mohamed", grade: "PES", etablissement: "FSJES", expertise: null, axe: "Gouvernance et territoires" }],
  axes: [
    {
      id: 1,
      intitule: "Gouvernance et territoires",
      objectifs: ["Objectif 1"],
      problematiques: ["Problématique 1"],
      coordinateurs: [{ nom: "Bougroum", prenom: "Mohamed" }],
      membres: ["Sara Idrissi"],
    },
  ],
  membres: [
    { nom: "Idrissi", prenom: "Sara", grade: null, etablissement: "FSJES", laboratoire: null, statut: "permanent", open_research_url: null, axe_principal: "Gouvernance et territoires" },
  ],
  doctorants: [
    { nom: "Alaoui", prenom: "Mehdi", sujet_these: "Eau et territoires", annee_premiere_inscription: "2024", directeur_these: "M. Bougroum", co_directeur_these: null, etablissement_inscription: "UCA", laboratoire: null },
  ],
  competences: { domaines_expertise: ["Économie"], competences_scientifiques: [], savoir_faire: [], services_prestations: [] },
  partenariats: { academiques: ["L’académie"], socio_economiques: [], reseaux_consortiums: [] },
  rapport: { titre: null, description: null, fichier_url: null },
  statistiques: { chercheurs: 1, chercheurs_permanents: 1, doctorants: 1, axes: 1 },
  publie_at: "2026-12-01T10:00:00+00:00",
  annonces: [],
};

function json(body: unknown, status = 200) {
  return Promise.resolve(new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } }));
}

beforeEach(() => {
  vi.spyOn(globalThis, "fetch").mockImplementation((input: RequestInfo | URL) => {
    const url = new URL(String(input));
    if (url.pathname.endsWith("/api/centres")) {
      return json({ data: centres, statistiques: { centres: 2, chercheurs: 6, doctorants: 2, axes: 2, annonces: 1 } });
    }
    if (url.pathname.endsWith("/api/centres/d2t-m")) return json({ data: detail });
    if (url.pathname.includes("/api/centres/")) return json({ message: "Not found" }, 404);
    if (url.pathname.endsWith("/api/annonces")) {
      return json({ data: [annonce], meta: { current_page: 1, last_page: 1, total: 1 }, types: {} });
    }
    if (url.pathname.endsWith("/api/annonces/seminaire-ia")) return json({ data: annonce });
    return json({ message: "Not found" }, 404);
  });
});

afterEach(() => {
  document.body.innerHTML = "";
  vi.restoreAllMocks();
});

function renderAt(path: string, routes: ReactNode) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <CentresAuthProvider>
        <MemoryRouter initialEntries={[path]}>
          <Routes>{routes}</Routes>
        </MemoryRouter>
      </CentresAuthProvider>
    </QueryClientProvider>,
  );
}

describe("site public alimenté par l'API", () => {
  it("affiche les centres renvoyés par l'API sur l'accueil et navigue vers le répertoire", async () => {
    renderAt(
      "/",
      <>
        <Route path="/" element={<HomePage />} />
        <Route path="/centres" element={<CentersPage />} />
      </>,
    );

    // Every published centre is a tile leading to its page.
    expect((await screen.findByRole("link", { name: /Intelligence artificielle/ })).getAttribute("href")).toBe(
      "/centres/intelligence-artificielle",
    );
    const facts = screen.getByRole("list", { name: "Le réseau en chiffres" });
    expect(within(facts).getAllByRole("listitem").map((item) => item.textContent)).toEqual([
      "2centres",
      "6chercheurs",
      "2doctorants",
      "2axes de recherche",
    ]);
    expect(await screen.findByRole("heading", { name: "Séminaire sur l’explicabilité" })).toBeTruthy();

    fireEvent.click(screen.getByRole("link", { name: /Explorer les centres/ }));
    expect(await screen.findByRole("heading", { level: 1, name: "Les centres de recherche" })).toBeTruthy();
    expect(await screen.findByRole("heading", { name: "Défis contemporains & territoires" })).toBeTruthy();
  });

  it("filtre les centres par mot-clé ou axe et propose un état vide", async () => {
    renderAt("/centres", <Route path="/centres" element={<CentersPage />} />);

    await screen.findByRole("heading", { name: "Intelligence artificielle" });
    const search = screen.getByRole("searchbox", { name: "Rechercher un centre ou une thématique" });

    fireEvent.change(search, { target: { value: "gouvernance" } });
    expect(screen.getByRole("heading", { name: "Défis contemporains & territoires" })).toBeTruthy();
    expect(screen.queryByRole("heading", { name: "Intelligence artificielle" })).toBeNull();

    fireEvent.change(search, { target: { value: "astronomie" } });
    expect(screen.getByText("Aucun centre trouvé")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Afficher tous les centres" }));
    expect(screen.getByRole("heading", { name: "Intelligence artificielle" })).toBeTruthy();
  });

  it("affiche la fiche publiée d'un centre", async () => {
    renderAt("/centres/d2t-m", <Route path="/centres/:slug" element={<CenterDetailPage />} />);

    expect(await screen.findByRole("heading", { level: 1, name: "Défis contemporains & territoires" })).toBeTruthy();
    expect(screen.getByText("Présentation du centre.")).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Gouvernance et territoires" })).toBeTruthy();
    expect(screen.getByText("Eau et territoires")).toBeTruthy();
    const nav = screen.getByRole("navigation", { name: "Rubriques de la fiche" });
    expect(within(nav).getByRole("link", { name: "Doctorants" }).getAttribute("href")).toBe("#doctorants");
  });

  it("nomme la direction du centre en tête de sa fiche", async () => {
    renderAt("/centres/d2t-m", <Route path="/centres/:slug" element={<CenterDetailPage />} />);

    const direction = await screen.findByRole("region", { name: "Direction du centre" });
    expect(within(direction).getByText("Khadija Zahi")).toBeTruthy();
    // Without a photo, her initials.
    expect(direction.querySelector(".center-direction__monogram")?.textContent).toBe("KZ");
    expect(within(direction).getByText("Faculté des Lettres et des Sciences Humaines Marrakech")).toBeTruthy();
    // In the header, before the figures.
    const chiffres = screen.getByRole("list", { name: "Le centre en chiffres" });
    expect(direction.compareDocumentPosition(chiffres) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("montre la photo d’un chercheur, et les initiales d’un doctorant qui n’en a pas", async () => {
    const avecPhoto = {
      ...detail,
      membres: [{ ...detail.membres[0], photo_url: "/storage/centres/photos/sara.jpg" }],
    };
    vi.mocked(globalThis.fetch).mockImplementation((input: RequestInfo | URL) =>
      String(input).endsWith("/api/centres/d2t-m") ? json({ data: avecPhoto }) : json({ data: centres, statistiques: {} }),
    );
    renderAt("/centres/d2t-m", <Route path="/centres/:slug" element={<CenterDetailPage />} />);

    const chercheurs = await screen.findByRole("list", { name: /chercheurs/i });
    const carte = within(chercheurs).getByRole("heading", { name: "Sara Idrissi" }).closest("li") as HTMLElement;
    expect(carte.querySelector("img.person-avatar")?.getAttribute("src")).toContain("/storage/centres/photos/sara.jpg");

    const ligne = screen.getByText("Mehdi Alaoui").closest("tr") as HTMLElement;
    expect(ligne.querySelector(".person-avatar--initials")?.textContent).toBe("MA");
  });

  it("montre la photo de la direction à la place des initiales", async () => {
    vi.mocked(globalThis.fetch).mockImplementation((input: RequestInfo | URL) =>
      String(input).endsWith("/api/centres/d2t-m")
        ? json({ data: { ...detail, portrait_direction: { url: "/api/centres/5/portrait/abc.jpg" } } })
        : json({ data: centres, statistiques: {} }),
    );
    renderAt("/centres/d2t-m", <Route path="/centres/:slug" element={<CenterDetailPage />} />);

    const direction = await screen.findByRole("region", { name: "Direction du centre" });
    const photo = direction.querySelector("img.center-direction__photo");
    expect(photo?.getAttribute("src")).toContain("/api/centres/5/portrait/abc.jpg");
    expect(direction.querySelector(".center-direction__monogram")).toBeNull();
  });

  it("met en forme un nom saisi en capitales et n’affiche rien sans direction", async () => {
    vi.mocked(globalThis.fetch).mockImplementation((input: RequestInfo | URL) =>
      String(input).endsWith("/api/centres/d2t-m")
        ? json({ data: { ...detail, direction: [{ prenom: null, nom: "RAKRAK SAID", etablissement: null }] } })
        : json({ data: centres, statistiques: {} }),
    );
    const { unmount } = renderAt("/centres/d2t-m", <Route path="/centres/:slug" element={<CenterDetailPage />} />);
    const direction = await screen.findByRole("region", { name: "Direction du centre" });
    expect(within(direction).getByText("Rakrak Said")).toBeTruthy();
    unmount();

    vi.mocked(globalThis.fetch).mockImplementation((input: RequestInfo | URL) =>
      String(input).endsWith("/api/centres/d2t-m")
        ? json({ data: { ...detail, direction: [] } })
        : json({ data: centres, statistiques: {} }),
    );
    renderAt("/centres/d2t-m", <Route path="/centres/:slug" element={<CenterDetailPage />} />);
    await screen.findByRole("heading", { level: 1, name: "Défis contemporains & territoires" });
    expect(screen.queryByRole("region", { name: "Direction du centre" })).toBeNull();
  });

  it("annonce une fiche en préparation quand le centre n’a encore rien publié", async () => {
    const vide = {
      ...detail,
      resume: null,
      mots_cles: [],
      presentation: { presentation_breve: null, domaine_scientifique: null, ambition_scientifique: null, valeur_ajoutee: null, contribution_universite_territoire: null },
      projet_federateur: null,
      gouvernance: [],
      axes: [],
      membres: [],
      doctorants: [],
      competences: { domaines_expertise: [], competences_scientifiques: [], savoir_faire: [], services_prestations: [] },
      partenariats: { academiques: [], socio_economiques: [], reseaux_consortiums: [] },
    };
    vi.mocked(globalThis.fetch).mockImplementation((input: RequestInfo | URL) =>
      String(input).endsWith("/api/centres/d2t-m") ? json({ data: vide }) : json({ data: centres, statistiques: {} }),
    );
    renderAt("/centres/d2t-m", <Route path="/centres/:slug" element={<CenterDetailPage />} />);

    expect(await screen.findByRole("heading", { level: 1, name: "Défis contemporains & territoires" })).toBeTruthy();
    const note = screen.getByRole("note");
    expect(note.textContent).toContain("Fiche en préparation");
    expect(screen.queryByRole("navigation", { name: "Rubriques de la fiche" })).toBeNull();
  });

  it("n’affiche pas la note « en préparation » sur une fiche renseignée", async () => {
    renderAt("/centres/d2t-m", <Route path="/centres/:slug" element={<CenterDetailPage />} />);
    await screen.findByRole("heading", { level: 1, name: "Défis contemporains & territoires" });
    expect(screen.queryByText("Fiche en préparation")).toBeNull();
  });

  it("redirige vers le répertoire pour un centre inconnu", async () => {
    renderAt(
      "/centres/inconnu",
      <>
        <Route path="/centres" element={<CentersPage />} />
        <Route path="/centres/:slug" element={<CenterDetailPage />} />
      </>,
    );
    expect(await screen.findByRole("heading", { level: 1, name: "Les centres de recherche" })).toBeTruthy();
  });

  it("place le titre d’une annonce au-dessus de sa photo", async () => {
    const avecPhoto = { ...annonce, photo_url: "/storage/annonces/photo.webp", photo_alt: "Salle du séminaire" };
    vi.mocked(globalThis.fetch).mockImplementation((input: RequestInfo | URL) => {
      const url = new URL(String(input));
      if (url.pathname.endsWith("/api/annonces")) {
        return json({ data: [avecPhoto], meta: { current_page: 1, last_page: 1, total: 1 }, types: {} });
      }
      return json({ data: [], statistiques: { centres: 0, chercheurs: 0, doctorants: 0, axes: 0, annonces: 0 } });
    });
    renderAt("/actualites", <Route path="/actualites" element={<NewsPage />} />);

    const titre = await screen.findByRole("heading", { level: 3, name: annonce.titre });
    const photo = screen.getByRole("img", { name: "Salle du séminaire" });
    expect(titre.compareDocumentPosition(photo) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("ouvre une annonce dans la fenêtre de lecture puis la ferme", async () => {
    HTMLDialogElement.prototype.showModal ??= function showModal(this: HTMLDialogElement) {
      this.setAttribute("open", "");
    };
    HTMLDialogElement.prototype.close ??= function close(this: HTMLDialogElement) {
      this.removeAttribute("open");
    };

    renderAt("/actualites", <Route path="/actualites" element={<NewsPage />} />);

    fireEvent.click(await screen.findByRole("button", { name: /^Lire l’annonce\s:\s/ }));
    expect(await screen.findByText("Second paragraphe.")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Fermer" }));
    expect(screen.queryByText("Second paragraphe.")).toBeNull();
  });
});
