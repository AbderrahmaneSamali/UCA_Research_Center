import { describe, expect, it } from "vitest";
import { casseNom, compte, nomAffiche } from "./format";

describe("casseNom", () => {
  it("shows names typed in capitals or lower case the same way", () => {
    expect(casseNom("SAID AZZIOUI")).toBe("Said Azzioui");
    expect(casseNom("Hassan KAMIL")).toBe("Hassan Kamil");
    expect(casseNom("monia alazali")).toBe("Monia Alazali");
  });

  it("handles hyphens, apostrophes and accents", () => {
    expect(casseNom("FATIMA-ZAHRA EL AOURI")).toBe("Fatima-Zahra El Aouri");
    expect(casseNom("AÏT BEN-ÉLIE")).toBe("Aït Ben-Élie");
    expect(casseNom("N’DIAYE")).toBe("N’Diaye");
  });

  it("keeps a word typed in mixed case on purpose and trims spaces", () => {
    expect(casseNom("  Ronald   McKenzie ")).toBe("Ronald McKenzie");
    expect(casseNom(null)).toBe("");
  });

  it("builds the display name from first and last name", () => {
    expect(nomAffiche({ prenom: "ZAHRA", nom: "El AOURI" })).toBe("Zahra El Aouri");
  });
});

describe("compte", () => {
  it("keeps the count and its noun together", () => {
    expect(compte(1, "axe")).toBe("1\u00a0axe");
    expect(compte(4, "axe")).toBe("4\u00a0axes");
  });
});
