import { cleanup, render, screen, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CentresAuthProvider } from "../../hooks/useCentresAuth";
import { LangueProvider } from "../../lib/i18n";
import { presentationEn, presentationFr } from "../../lib/presentation-content";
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

function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <LangueProvider>
        <CentresAuthProvider>
          <MemoryRouter initialEntries={["/presentation"]}>
            <Routes>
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

describe("page Présentation", () => {
  it("liste les centres publiés entre les missions et le portail, chacun menant à sa fiche", async () => {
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
    // Placed after the missions and before the closing "portail" band.
    const section = liste.closest("section") as HTMLElement;
    expect(section.previousElementSibling?.id).toBe("missions");
    expect(section.nextElementSibling?.getAttribute("aria-labelledby")).toBe("portal-title");
  });

  it("n’affiche pas la liste des centres tant qu’aucun n’est publié", () => {
    renderPage();
    expect(screen.queryByRole("list", { name: presentationFr.centres.listLabel })).toBeNull();
  });

  it("présente les centres, leurs quatre traits, huit objectifs et treize missions", () => {
    renderPage();

    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(presentationFr.title);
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
    // The figures in the hero follow the text.
    const chiffres = screen.getByRole("list", { name: presentationFr.figures.label });
    expect(within(chiffres).getAllByRole("listitem").map((li) => li.querySelector("strong")?.textContent)).toEqual([
      "4",
      "8",
      "13",
    ]);
    expect(screen.getByRole("link", { name: /Explorer les centres/ }).getAttribute("href")).toBe("/centres");
  });

  it("s’affiche en anglais", () => {
    window.localStorage.setItem("uca:langue", "en");
    renderPage();

    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(presentationEn.title);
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
