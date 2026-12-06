import { cleanup, render, screen, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CentresAuthProvider } from "../../hooks/useCentresAuth";
import { LangueProvider } from "../../lib/i18n";
import { presentationEn, presentationFr } from "../../lib/presentation-content";
import HomePage from "./HomePage";
import PresentationPage from "./PresentationPage";

beforeEach(() => {
  window.localStorage.clear();
  vi.spyOn(globalThis, "fetch").mockImplementation(() =>
    Promise.resolve(new Response(JSON.stringify({ message: "Unauthenticated." }), { status: 401 })),
  );
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  window.localStorage.clear();
});

function renderPage(path = "/") {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <LangueProvider>
        <CentresAuthProvider>
          <MemoryRouter initialEntries={[path]}>
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/presentation" element={<PresentationPage />} />
            </Routes>
          </MemoryRouter>
        </CentresAuthProvider>
      </LangueProvider>
    </QueryClientProvider>,
  );
}

const centre = (slug: string, nom: string) => ({
  id: slug.length,
  slug,
  nom,
  acronyme: null,
  descripteur: null,
  resume: `Résumé de ${nom}.`,
  image_url: null,
  image_alt: null,
  accent: "clay",
  mots_cles: [],
});

describe("présentation sur la page d’accueil", () => {
  it("termine l’accueil par les centres publiés, chacun menant à sa fiche", async () => {
    vi.mocked(globalThis.fetch).mockImplementation((input) =>
      Promise.resolve(
        String(input).endsWith("/centres")
          ? new Response(
              JSON.stringify({
                data: [centre("eau", "Eau"), centre("intelligence-artificielle", "Intelligence artificielle")],
                statistiques: { centres: 2, chercheurs: 0, axes: 0, doctorants: 0 },
              }),
              { status: 200, headers: { "Content-Type": "application/json" } },
            )
          : new Response(JSON.stringify({ message: "Unauthenticated." }), { status: 401 }),
      ),
    );
    renderPage();

    const liste = await screen.findByRole("list", { name: presentationFr.centres.listLabel });
    expect(within(liste).getByRole("link", { name: "Intelligence artificielle" }).getAttribute("href")).toBe(
      "/centres/intelligence-artificielle",
    );
    // The title counts the published centres.
    expect(screen.getByRole("heading", { name: "Explorer les 2 centres thématiques" })).toBeTruthy();
    // The last section of the page, after the missions (no news here), and
    // plain since the missions above are tinted.
    const section = liste.closest("section") as HTMLElement;
    expect(section.previousElementSibling?.id).toBe("missions");
    expect(section.nextElementSibling?.classList.contains("closing-band")).toBe(true);
    expect(section.classList.contains("home-section--tinted")).toBe(false);
    expect(section.textContent).toContain(presentationFr.centres.description);
  });

  it("n’affiche pas la liste des centres tant qu’aucun n’est publié", () => {
    renderPage();
    expect(screen.queryByRole("list", { name: presentationFr.centres.listLabel })).toBeNull();
  });

  it("présente les centres, leurs quatre traits, huit objectifs et treize missions", () => {
    renderPage();

    expect(screen.getByRole("heading", { level: 2, name: presentationFr.intro.statement })).toBeTruthy();
    const piliers = document.getElementById("piliers") as HTMLElement;
    expect(within(piliers).getAllByRole("heading", { level: 3 })).toHaveLength(4);
    const objectifs = document.getElementById("objectifs") as HTMLElement;
    expect(within(objectifs).getAllByRole("heading", { level: 3 }).map((h) => h.textContent)).toEqual(
      presentationFr.objectives.items.map((item) => item.title),
    );
    const missions = document.getElementById("missions") as HTMLElement;
    const items = within(missions).getAllByRole("listitem");
    expect(items).toHaveLength(13);
    expect(items[12].textContent?.startsWith("13")).toBe(true);
  });

  it("mène les anciennes adresses /presentation vers la même section de l’accueil", () => {
    renderPage("/presentation#missions");

    expect(screen.getByRole("heading", { level: 2, name: presentationFr.missions.title })).toBeTruthy();
    expect(document.getElementById("missions")).toBeTruthy();
  });

  it("s’affiche en anglais", () => {
    window.localStorage.setItem("uca:langue", "en");
    renderPage();

    expect(screen.getByRole("heading", { level: 2, name: presentationEn.intro.statement })).toBeTruthy();
    expect(screen.getByRole("heading", { level: 2, name: presentationEn.role.title })).toBeTruthy();
    expect(screen.queryByText(presentationFr.intro.statement)).toBeNull();
  });

  it("garde le même nombre d’éléments en français et en anglais", () => {
    expect(presentationEn.pillars.items).toHaveLength(presentationFr.pillars.items.length);
    expect(presentationEn.objectives.items).toHaveLength(presentationFr.objectives.items.length);
    expect(presentationEn.role.flow).toHaveLength(presentationFr.role.flow.length);
    expect(presentationEn.role.verbs).toHaveLength(presentationFr.role.verbs.length);
    expect(presentationEn.missions.groups.map((g) => g.items.length)).toEqual(
      presentationFr.missions.groups.map((g) => g.items.length),
    );
  });
});
