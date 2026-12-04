import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { BulletList, parseRichText, RichText, stripListMarker } from "./RichText";

afterEach(() => cleanup());

describe("parseRichText", () => {
  it("returns nothing for empty or blank input", () => {
    expect(parseRichText(null)).toEqual([]);
    expect(parseRichText("   \n\n  ")).toEqual([]);
  });

  it("splits paragraphs on blank lines and on sentence-ending line breaks", () => {
    expect(parseRichText("Premier paragraphe.\n\nDeuxième.\nTroisième.")).toEqual([
      { kind: "p", text: "Premier paragraphe." },
      { kind: "p", text: "Deuxième." },
      { kind: "p", text: "Troisième." },
    ]);
  });

  it("joins lines cut in the middle of a sentence (PDF paste)", () => {
    expect(parseRichText("Texte collé depuis un PDF\navec des retours à la ligne\nau milieu.")).toEqual([
      { kind: "p", text: "Texte collé depuis un PDF avec des retours à la ligne au milieu." },
    ]);
  });

  it("keeps the hyphen of a word split across lines", () => {
    expect(parseRichText("développement socio-\néconomique durable")).toEqual([
      { kind: "p", text: "développement socio-économique durable" },
    ]);
  });

  it("detects bulleted and numbered lists, whatever the marker", () => {
    expect(parseRichText("Le centre vise à :\n- structurer\n• produire\n– accompagner\n\n1. Comprendre\n2) Évaluer")).toEqual([
      { kind: "p", text: "Le centre vise à :" },
      { kind: "ul", items: ["structurer", "produire", "accompagner"] },
      { kind: "ol", items: ["Comprendre", "Évaluer"] },
    ]);
  });

  it("joins a wrapped list item back onto the item", () => {
    expect(parseRichText("- produire des données ouvertes et\nréutilisables\n- accompagner")).toEqual([
      { kind: "ul", items: ["produire des données ouvertes et réutilisables", "accompagner"] },
    ]);
  });

  it("normalises Windows line endings, tabs and non-breaking spaces", () => {
    expect(parseRichText("Un texte\r\n\r\nDeux\t\tmots.")).toEqual([
      { kind: "p", text: "Un texte" },
      { kind: "p", text: "Deux mots." },
    ]);
  });
});

describe("stripListMarker", () => {
  it("removes typed markers but leaves plain text alone", () => {
    expect(stripListMarker("- Objectif")).toBe("Objectif");
    expect(stripListMarker("• Objectif")).toBe("Objectif");
    expect(stripListMarker("12. Objectif")).toBe("Objectif");
    expect(stripListMarker("Objectif-clé")).toBe("Objectif-clé");
    expect(stripListMarker("2025 en chiffres")).toBe("2025 en chiffres");
  });
});

describe("RichText", () => {
  it("renders paragraphs, lists and safe links", () => {
    const { container } = render(
      <RichText text={"Voir https://www.uca.ma/fr/recherche/.\n\n- un\n- deux"} />,
    );
    const link = screen.getByRole("link", { name: "uca.ma/fr/recherche" });
    expect(link.getAttribute("href")).toBe("https://www.uca.ma/fr/recherche/");
    expect(link.getAttribute("rel")).toBe("noopener noreferrer");
    expect(container.querySelector("p")?.textContent).toBe("Voir uca.ma/fr/recherche.");
    expect(screen.getAllByRole("listitem").map((item) => item.textContent)).toEqual(["un", "deux"]);
  });

  it("renders titles, quotes, bold, italic and named links", () => {
    const { container } = render(
      <RichText
        text={["## Programme", "### Matin", "Un **atelier** _ouvert_ : [s’inscrire](https://uca.ma/i).", "> Citation"].join("\n\n")}
      />,
    );
    expect(container.querySelector("h3")?.textContent).toBe("Programme");
    expect(container.querySelector("h4")?.textContent).toBe("Matin");
    expect(container.querySelector("strong")?.textContent).toBe("atelier");
    expect(container.querySelector("em")?.textContent).toBe("ouvert");
    expect(container.querySelector("blockquote")?.textContent).toBe("Citation");
    expect(screen.getByRole("link", { name: "s’inscrire" }).getAttribute("href")).toBe("https://uca.ma/i");
  });

  it("never renders HTML typed in the text", () => {
    const { container } = render(<RichText text={'<img src=x onerror="alert(1)"> **gras**'} />);
    expect(container.querySelector("img")).toBeNull();
    expect(container.textContent).toContain("<img");
  });

  it("renders nothing for empty text", () => {
    const { container } = render(<RichText text="  " />);
    expect(container.innerHTML).toBe("");
  });
});

describe("BulletList", () => {
  it("strips markers and drops empty items", () => {
    render(<BulletList items={["- un", "", "• deux"]} />);
    expect(screen.getAllByRole("listitem").map((item) => item.textContent)).toEqual(["un", "deux"]);
  });
});
