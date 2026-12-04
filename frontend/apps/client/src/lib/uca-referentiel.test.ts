import { describe, expect, it } from "vitest";
import { correspond, ETABLISSEMENTS, GRADES, LABORATOIRES, normaliser, trouverOption } from "./uca-referentiel";

describe("référentiel UCA", () => {
  it("holds the three grades, the 21 établissements and the accredited structures", () => {
    expect(GRADES[0].options.map((o) => o.value)).toEqual(["PA", "PH", "PES"]);
    expect(ETABLISSEMENTS.flatMap((g) => g.options)).toHaveLength(21);
    expect(LABORATOIRES.flatMap((g) => g.options)).toHaveLength(76);
    const valeurs = LABORATOIRES.flatMap((g) => g.options.map((o) => o.value));
    expect(new Set(valeurs).size).toBe(valeurs.length);
  });

  it("recognises older spellings already saved in dossiers", () => {
    expect(trouverOption(ETABLISSEMENTS, "FST Marrakech")?.value).toBe("Faculté des Sciences et Techniques Marrakech");
    expect(trouverOption(ETABLISSEMENTS, "  faculte des sciences semlalia  ")?.value).toBe(
      "Faculté des Sciences Semlalia Marrakech",
    );
    expect(trouverOption(GRADES, "pes")?.value).toBe("PES");
    expect(trouverOption(GRADES, "Professeur habilité")?.value).toBe("PH");
    expect(trouverOption(ETABLISSEMENTS, "Université Mohammed V")).toBeNull();
    expect(trouverOption(ETABLISSEMENTS, "")).toBeNull();
  });

  it("searches without accents, apostrophes or word order mattering", () => {
    expect(normaliser("École  d’Ingénierie")).toBe("ecole d'ingenierie");
    expect(correspond("informatique d'ingenierie", ["Laboratoire d’Ingénierie Informatique et Systèmes"])).toBe(true);
    expect(correspond("safi ensa", ["École Nationale des Sciences Appliquées Safi", "ENSA Safi"])).toBe(true);
    expect(correspond("rabat", ["École Nationale des Sciences Appliquées Safi"])).toBe(false);
  });
});
