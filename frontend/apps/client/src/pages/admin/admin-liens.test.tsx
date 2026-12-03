import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Lien, LiensReponse } from "@/lib/centres-api";
import AdminLiensPage from "./AdminLiensPage";

const lien = (id: number, rubrique: string, libelle: string, url: string, principal = true): Lien => ({
  id,
  rubrique,
  libelle,
  url,
  description: null,
  position: id,
  interne: url.startsWith("/"),
  principal,
});

const reponse: LiensReponse = {
  data: [
    lien(1, "Authentification", "Connexion", "/connexion"),
    lien(2, "Authentification", "Mot de passe oublié", "/mot-de-passe-oublie"),
    lien(3, "Université", "Site de l’UCA", "https://www.uca.ma", false),
  ],
  rubriques: ["Authentification", "Université"],
  principaux_manquants: 2,
};

const api = vi.hoisted(() => ({
  liens: vi.fn(),
  creerLien: vi.fn(),
  deplacerLien: vi.fn(),
  retablirLiens: vi.fn(),
}));

vi.mock("@/lib/centres-api", async (importOriginal) => {
  const original = await importOriginal<typeof import("@/lib/centres-api")>();
  return { ...original, adminApi: { ...original.adminApi, ...api } };
});

vi.mock("@/hooks/useCentresAuth", () => ({
  useCentresAuth: () => ({
    user: { id: 1, name: "Admin", email: "admin@uca.ac.ma", role: "admin", centres: [] },
    logout: vi.fn(),
  }),
}));

function afficher() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <AdminLiensPage />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("AdminLiensPage", () => {
  it("lists the links by section with their full address", async () => {
    api.liens.mockResolvedValue(reponse);
    afficher();

    const auth = (await screen.findByRole("heading", { name: /Authentification/ })).closest("section")!;
    expect(within(auth).getByRole("link", { name: /^Connexion/ }).getAttribute("href")).toBe(`${window.location.origin}/connexion`);
    expect(within(auth).getByText(`${window.location.origin}/mot-de-passe-oublie`)).toBeTruthy();
    expect((within(auth).getByRole("button", { name: "Monter Connexion" }) as HTMLButtonElement).disabled).toBe(true);
    expect((within(auth).getByRole("button", { name: "Descendre Mot de passe oublié" }) as HTMLButtonElement).disabled).toBe(true);

    const univ = screen.getByRole("heading", { name: /Université/ }).closest("section")!;
    expect(within(univ).getByRole("link", { name: /^Site de l’UCA/ }).getAttribute("href")).toBe("https://www.uca.ma");
    expect(within(univ).getByText("Site externe")).toBeTruthy();

    expect(screen.getByRole("button", { name: /Rétablir les liens principaux \(2\)/ })).toBeTruthy();
  });

  it("filters the links with the search field", async () => {
    api.liens.mockResolvedValue(reponse);
    afficher();
    await screen.findByText("Connexion");

    fireEvent.change(screen.getByRole("searchbox", { name: "Rechercher un lien" }), { target: { value: "uca.ma" } });
    expect(screen.queryByRole("heading", { name: /Authentification/ })).toBeNull();
    expect(screen.getByRole("heading", { name: /Université/ })).toBeTruthy();
  });

  it("adds a link in the section it was started from", async () => {
    api.liens.mockResolvedValue(reponse);
    api.creerLien.mockResolvedValue({ ...reponse, message: "Lien ajouté." });
    afficher();

    const auth = (await screen.findByRole("heading", { name: /Authentification/ })).closest("section")!;
    fireEvent.click(within(auth).getByRole("button", { name: /Ajouter ici/ }));

    const dialog = await screen.findByRole("dialog");
    expect((within(dialog).getByLabelText(/Rubrique/) as HTMLInputElement).value).toBe("Authentification");
    fireEvent.change(within(dialog).getByLabelText(/Libellé/), { target: { value: "Réinitialiser" } });
    fireEvent.change(within(dialog).getByLabelText(/Adresse/), { target: { value: "/reinitialiser-mot-de-passe" } });
    fireEvent.click(within(dialog).getByRole("button", { name: "Ajouter le lien" }));

    await waitFor(() =>
      expect(api.creerLien).toHaveBeenCalledWith({
        rubrique: "Authentification",
        libelle: "Réinitialiser",
        url: "/reinitialiser-mot-de-passe",
        description: null,
      }),
    );
  });

  it("moves a link down", async () => {
    api.liens.mockResolvedValue(reponse);
    api.deplacerLien.mockResolvedValue({ ...reponse, message: "Ordre des liens enregistré." });
    afficher();

    fireEvent.click(await screen.findByRole("button", { name: "Descendre Connexion" }));
    await waitFor(() => expect(api.deplacerLien).toHaveBeenCalledWith(1, "bas"));
  });
});
