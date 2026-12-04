import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { AnnonceGestion } from "@/lib/centres-api";
import AdminAnnoncesPage from "./AdminAnnoncesPage";

const annonce = (id: number, titre: string, statut: AnnonceGestion["statut"]): AnnonceGestion => ({
  id,
  slug: `annonce-${id}`,
  type: "seminaires",
  type_label: "Séminaires",
  titre,
  resume: "Une matinée d’échanges.",
  description: "Programme détaillé.",
  photo_url: null,
  photo_alt: null,
  date_evenement: null,
  lieu: null,
  lien_externe: null,
  publie_at: statut === "publie" ? "2026-12-01T10:00:00+00:00" : null,
  centre: { slug: "ia", nom: "Intelligence artificielle", acronyme: "IA" },
  statut,
  masquee: false,
  motif_refus: null,
  soumise_at: "2026-12-03T10:00:00+00:00",
  validee_at: null,
  auteur: "Resp",
  created_at: null,
  updated_at: null,
});

const api = vi.hoisted(() => ({
  annonces: vi.fn(),
  centres: vi.fn(),
  decisionAnnonce: vi.fn(),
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
  api.centres.mockResolvedValue({ data: [] });
  api.annonces.mockResolvedValue({
    data: [annonce(1, "Séminaire IA", "en_attente"), annonce(2, "Conférence", "publie")],
    types: {},
    en_attente: 1,
  });
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <AdminAnnoncesPage />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("AdminAnnoncesPage", () => {
  it("valide une annonce en attente", async () => {
    api.decisionAnnonce.mockResolvedValue({ message: "Annonce validée et publiée sur le site.", data: annonce(1, "Séminaire IA", "publie") });
    afficher();

    expect(await screen.findByText("1 annonce attend votre validation.")).toBeTruthy();
    const ligne = screen.getByRole("button", { name: "Séminaire IA" }).closest("tr") as HTMLElement;
    fireEvent.click(within(ligne).getByRole("button", { name: /Valider/ }));

    await waitFor(() => expect(api.decisionAnnonce).toHaveBeenCalledWith(1, { decision: "valider" }));
    // A published annonce cannot be validated again.
    const publiee = screen.getByRole("button", { name: "Conférence" }).closest("tr") as HTMLElement;
    expect(within(publiee).queryByRole("button", { name: /Valider/ })).toBeNull();
  });

  it("refuse une annonce avec un motif", async () => {
    api.decisionAnnonce.mockResolvedValue({ message: "Annonce refusée.", data: annonce(1, "Séminaire IA", "refusee") });
    afficher();

    const ligne = (await screen.findByRole("button", { name: "Séminaire IA" })).closest("tr") as HTMLElement;
    fireEvent.click(within(ligne).getByRole("button", { name: /Refuser/ }));

    const envoyer = await screen.findByRole("button", { name: "Refuser l’annonce" });
    expect((envoyer as HTMLButtonElement).disabled).toBe(true);
    fireEvent.change(screen.getByLabelText("Motif"), { target: { value: "Ajoutez la date." } });
    fireEvent.click(envoyer);

    await waitFor(() =>
      expect(api.decisionAnnonce).toHaveBeenCalledWith(1, { decision: "refuser", motif: "Ajoutez la date." }),
    );
  });
});
