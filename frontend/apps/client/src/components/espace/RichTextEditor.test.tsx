import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { RichTextEditor, RichTextField } from "./RichTextEditor";

afterEach(() => cleanup());

describe("RichTextEditor", () => {
  it("shows the stored text formatted", () => {
    render(<RichTextEditor ariaLabel="Description" value={"## Titre\n\nUn **mot** fort.\n\n- un\n- deux"} onChange={() => {}} />);
    const box = screen.getByRole("textbox", { name: "Description" });
    expect(box.querySelector("h3")?.textContent).toBe("Titre");
    expect(box.querySelector("strong")?.textContent).toBe("mot");
    expect(box.querySelectorAll("li")).toHaveLength(2);
    expect(screen.getByRole("toolbar", { name: "Mise en forme du texte" })).toBeTruthy();
    expect(screen.getByText(/6 mots/)).toBeTruthy();
  });

  it("sends back the text when the content changes", () => {
    const onChange = vi.fn();
    render(<RichTextEditor ariaLabel="Description" value="" onChange={onChange} />);
    const box = screen.getByRole("textbox", { name: "Description" });
    box.innerHTML = "<p>Bonjour <b>tout</b> le monde</p><ul><li>un</li></ul>";
    fireEvent.input(box);
    expect(onChange).toHaveBeenCalledWith("Bonjour **tout** le monde\n\n- un");
  });

  it("is labelled by its field and hides the toolbar when read-only", () => {
    render(<RichTextField label="Description" value="Texte" disabled onChange={() => {}} />);
    const box = screen.getByRole("textbox", { name: "Description" });
    expect(box.getAttribute("contenteditable")).toBe("false");
    expect(screen.queryByRole("toolbar")).toBeNull();
  });

  it("warns past the advised length", () => {
    render(<RichTextEditor ariaLabel="Projet" value="un deux trois" maxWords={2} onChange={() => {}} />);
    expect(screen.getByText("3 mots · 2 mots au maximum").className).toContain("rte__advice");
  });
});
