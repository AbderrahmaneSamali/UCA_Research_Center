import { cleanup, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it } from "vitest";
import type { AnnoncePublique } from "@/lib/centres-api";
import { AnnoncePreviewDialog } from "./AnnoncePreviewDialog";

afterEach(() => cleanup());

const annonce: AnnoncePublique = {
  id: 0,
  slug: "",
  type: "seminaires",
  type_label: "Séminaires",
  titre: "Séminaire IA",
  resume: "Une matinée d’échanges.",
  description: "## Programme\n\nUn **atelier** pratique.",
  photo_url: null,
  photo_alt: null,
  date_evenement: "2026-12-20",
  lieu: "FSTG",
  lien_externe: null,
  publie_at: null,
  centre: { slug: "ia", nom: "Intelligence artificielle", acronyme: "IA" },
};

describe("AnnoncePreviewDialog", () => {
  it("shows the card and the opened annonce", () => {
    render(
      <MemoryRouter>
        <AnnoncePreviewDialog annonce={annonce} open onOpenChange={() => {}} />
      </MemoryRouter>,
    );
    const dialog = screen.getByRole("dialog");
    expect(dialog.querySelector(".story-card h3")?.textContent).toBe("Séminaire IA");
    expect(dialog.querySelector(".story-dialog__article h2")?.textContent).toBe("Séminaire IA");
    expect(dialog.querySelector(".story-dialog__body h3")?.textContent).toBe("Programme");
    expect(dialog.querySelector(".story-dialog__body strong")?.textContent).toBe("atelier");
    // The link to the centre would leave the form being edited.
    expect(screen.queryByRole("link", { name: /Intelligence|IA/ })).toBeNull();
    expect(screen.getByRole("button", { name: "Fermer l’aperçu" })).toBeTruthy();
  });
});
