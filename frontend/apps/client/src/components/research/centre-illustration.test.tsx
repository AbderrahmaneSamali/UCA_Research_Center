import { cleanup, render } from "@testing-library/react";
import { Droplets, FlaskConical, Waves } from "lucide-react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it } from "vitest";
import type { CentreResume } from "../../lib/centres-api";
import { LangueProvider } from "../../lib/i18n";
import { iconeDuCentre } from "./CentreIllustration";
import { CenterCard } from "./ResearchBlocks";

afterEach(cleanup);

const centre = (image_url: string | null): CentreResume => ({
  id: 1,
  slug: "eau",
  nom: "Eau",
  acronyme: null,
  descripteur: null,
  resume: null,
  image_url,
  image_alt: null,
  accent: "clay",
  mots_cles: [],
});

function renderCard(image_url: string | null) {
  return render(
    <LangueProvider>
      <MemoryRouter>
        <CenterCard center={centre(image_url)} />
      </MemoryRouter>
    </LangueProvider>,
  );
}

describe("illustration d’un centre sans photo", () => {
  it("remplace la photo manquante par l’illustration du thème", () => {
    const { container } = renderCard(null);
    const illustration = container.querySelector(".centre-illustration");
    expect(illustration?.getAttribute("aria-hidden")).toBe("true");
    expect(illustration?.querySelector("svg")).toBeTruthy();
    expect(container.querySelector("img")).toBeNull();
  });

  it("s’efface dès que le centre a sa photo", () => {
    const { container } = renderCard("/storage/centres/eau.jpg");
    expect(container.querySelector(".centre-illustration")).toBeNull();
    expect(container.querySelector("img")?.getAttribute("src")).toBe("/storage/centres/eau.jpg");
  });

  it("signale une présentation en cours quand le centre n’a pas de résumé", () => {
    const { container } = renderCard(null);
    expect(container.querySelector(".center-card__pending")?.textContent).toBe("Présentation en cours de rédaction.");
  });

  it("choisit l’icône par l’adresse, puis par le nom", () => {
    expect(iconeDuCentre({ slug: "eau", nom: "Eau" })).toBe(Droplets);
    expect(iconeDuCentre({ slug: "nouveau", nom: "Centre de la Mer et des océans" })).toBe(Waves);
    // "mer" only as a whole word: "Commerce" is not the sea.
    expect(iconeDuCentre({ slug: "autre", nom: "Commerce international" })).toBe(FlaskConical);
  });
});
