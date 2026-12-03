import { describe, expect, it } from "vitest";
import { accord, casseNom, compte, nomAffiche, nomCourt, suivant, themesFrequents } from "./format";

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

describe("accord", () => {
  it("agrees with any count", () => {
    expect(accord(0, "publié")).toBe("publié");
    expect(accord(1, "publié")).toBe("publié");
    expect(accord(12, "publié")).toBe("publiés");
    expect(accord(2, "axe de recherche", "axes de recherche")).toBe("axes de recherche");
  });
});

describe("nomCourt", () => {
  it("prefers the acronym and falls back to the name", () => {
    expect(nomCourt({ nom: "Intelligence artificielle", acronyme: "IA" })).toBe("IA");
    expect(nomCourt({ nom: "Intelligence artificielle", acronyme: "  " })).toBe("Intelligence artificielle");
    expect(nomCourt({ nom: "Intelligence artificielle", acronyme: null })).toBe("Intelligence artificielle");
  });
});

describe("themesFrequents", () => {
  it("ranks keywords by how many centres share them", () => {
    const listes = [["données", "langage"], ["Territoires", "données"], ["territoires", "eau"]];
    expect(themesFrequents(listes, 3)).toEqual(["données", "Territoires", "langage"]);
  });

  it("takes turns between centres when no keyword is shared", () => {
    const listes = [["ia", "langage", "données"], ["territoires", "société"]];
    expect(themesFrequents(listes, 4)).toEqual(["ia", "territoires", "langage", "société"]);
  });

  it("works with no centres", () => {
    expect(themesFrequents([], 6)).toEqual([]);
  });
});

describe("suivant", () => {
  const liste = ["a", "b", "c"];
  it("returns the next item and wraps round", () => {
    expect(suivant(liste, (x) => x === "a")).toBe("b");
    expect(suivant(liste, (x) => x === "c")).toBe("a");
  });

  it("returns nothing when there is no other item", () => {
    expect(suivant(["a"], (x) => x === "a")).toBeUndefined();
    expect(suivant([], () => true)).toBeUndefined();
  });

  it("starts at the first item when the current one is not listed", () => {
    expect(suivant(liste, (x) => x === "z")).toBe("a");
  });
});
