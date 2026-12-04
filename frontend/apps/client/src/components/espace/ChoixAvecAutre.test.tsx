import { useState } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { ETABLISSEMENTS } from "@/lib/uca-referentiel";
import { ChoixAvecAutre } from "./ChoixAvecAutre";

afterEach(() => cleanup());

let dernier = "";

function Harness({ initial = "" }: { initial?: string }) {
  const [value, setValue] = useState(initial);
  dernier = value;
  return (
    <ChoixAvecAutre
      label="Établissement"
      value={value}
      onChange={setValue}
      groupes={ETABLISSEMENTS}
      autreLabel="Autre université ou établissement"
    />
  );
}

const ouvrir = () => fireEvent.click(screen.getByRole("combobox"));

describe("ChoixAvecAutre", () => {
  it("picks an établissement found by its abbreviation", () => {
    render(<Harness />);
    ouvrir();
    fireEvent.change(screen.getByPlaceholderText("Rechercher…"), { target: { value: "fssm" } });
    fireEvent.click(screen.getByText("Faculté des Sciences Semlalia Marrakech"));
    expect(dernier).toBe("Faculté des Sciences Semlalia Marrakech");
    expect(screen.getByRole("combobox").getAttribute("aria-label")).toBe(
      "Établissement : Faculté des Sciences Semlalia Marrakech",
    );
  });

  it("opens a text box for « Autre », starting from what was searched", () => {
    render(<Harness />);
    ouvrir();
    fireEvent.change(screen.getByPlaceholderText("Rechercher…"), { target: { value: "Université de Lille" } });
    fireEvent.click(screen.getByRole("option", { name: /Autre université ou établissement/ }));
    const saisie = screen.getByLabelText("Établissement (autre, à préciser)") as HTMLInputElement;
    expect(saisie.value).toBe("Université de Lille");
    fireEvent.change(saisie, { target: { value: "Université de Lille, Faculté des sciences" } });
    expect(dernier).toBe("Université de Lille, Faculté des sciences");
  });

  it("keeps a saved name that is not in the list", () => {
    render(<Harness initial="Université Mohammed V" />);
    expect(screen.getByRole("combobox").textContent).toContain("Autre université ou établissement");
    expect((screen.getByLabelText("Établissement (autre, à préciser)") as HTMLInputElement).value).toBe(
      "Université Mohammed V",
    );
  });

  it("shows an older spelling as the matching établissement", () => {
    render(<Harness initial="FST Marrakech" />);
    expect(screen.getByRole("combobox").textContent).toContain("Faculté des Sciences et Techniques Marrakech");
    expect(screen.queryByLabelText("Établissement (autre, à préciser)")).toBeNull();
  });
});
