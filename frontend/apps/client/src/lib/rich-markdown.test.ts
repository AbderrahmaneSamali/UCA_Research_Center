import { describe, expect, it } from "vitest";
import { domToMarkdown, markdownToFragment, normalizeHref, parseInline, parseRichText, toPlainText } from "./rich-markdown";

function html(markup: string) {
  const box = document.createElement("div");
  box.innerHTML = markup;
  return box;
}

/** Text → editor DOM → text. */
function roundTrip(text: string) {
  const box = document.createElement("div");
  box.appendChild(markdownToFragment(text));
  return domToMarkdown(box);
}

describe("parseRichText", () => {
  it("reads titles, quotes and lists", () => {
    expect(parseRichText("## Objectifs\n\n### Court terme\n\n> Une phrase citée\n\n- un\n- deux\n\n1. premier")).toEqual([
      { kind: "h", level: 2, text: "Objectifs" },
      { kind: "h", level: 3, text: "Court terme" },
      { kind: "quote", text: "Une phrase citée" },
      { kind: "ul", items: ["un", "deux"] },
      { kind: "ol", items: ["premier"] },
    ]);
  });

  it("keeps escaped markers as text", () => {
    expect(parseRichText("1\\. Pas une liste")).toEqual([{ kind: "p", text: "1\\. Pas une liste" }]);
    expect(toPlainText("\\- tiret")).toBe("- tiret");
  });
});

describe("parseInline", () => {
  it("reads bold, italic and links", () => {
    expect(parseInline("Un **mot fort**, un _accent_ et [le site](https://uca.ma).")).toEqual([
      { t: "text", v: "Un " },
      { t: "b", c: [{ t: "text", v: "mot fort" }] },
      { t: "text", v: ", un " },
      { t: "i", c: [{ t: "text", v: "accent" }] },
      { t: "text", v: " et " },
      { t: "a", href: "https://uca.ma", c: [{ t: "text", v: "le site" }] },
      { t: "text", v: "." },
    ]);
  });

  it("leaves unsafe links and lone stars alone", () => {
    expect(parseInline("[clic](javascript:alert(1))")).toEqual([{ t: "text", v: "[clic](javascript:alert(1))" }]);
    expect(parseInline("5 * 3 = 15")).toEqual([{ t: "text", v: "5 * 3 = 15" }]);
    expect(parseInline("snake_case_name")).toEqual([{ t: "text", v: "snake_case_name" }]);
  });

  it("turns bare addresses into links", () => {
    const nodes = parseInline("Voir https://www.uca.ma/fr.");
    expect(nodes[1]).toEqual({ t: "a", href: "https://www.uca.ma/fr", bare: true, c: [{ t: "text", v: "uca.ma/fr" }] });
  });
});

describe("editor round trip", () => {
  it("keeps every format through the editor", () => {
    const text = [
      "## Programme",
      "Une **matinée** d’échanges _ouverte_ à tous : [inscription](https://uca.ma/inscription).",
      "### Intervenants",
      "- Pr **Alaoui**, IA\n- Dr Bennani",
      "1. Accueil\n2. Conférences",
      "> Le savoir se partage.",
      "Contact : https://fstg.uca.ma",
    ].join("\n\n");
    expect(roundTrip(text)).toBe(text);
  });

  it("escapes what would otherwise read as formatting", () => {
    const box = html("<p>- pas une liste</p><p>2025. Une année</p><p>Prix : 5*3 [note]</p>");
    const text = domToMarkdown(box);
    expect(text).toBe("\\- pas une liste\n\n2025. Une année\n\nPrix : 5\\*3 \\[note\\]");
    expect(toPlainText(text)).toBe("- pas une liste\n\n2025. Une année\n\nPrix : 5*3 [note]");
  });

  it("keeps plain texts written before the editor", () => {
    const old = "Le centre vise à :\n- structurer\n- produire\n\nUn texte collé depuis un PDF\navec des retours.";
    expect(roundTrip(old)).toBe("Le centre vise à :\n\n- structurer\n- produire\n\nUn texte collé depuis un PDF avec des retours.");
  });
});

describe("pasted HTML", () => {
  it("cleans up a Google Docs paste", () => {
    const docs = html(
      '<b style="font-weight:normal" id="docs-internal-guid"><h2><span>Titre</span></h2>' +
        '<p><span style="font-weight:700">Gras</span> et <span style="font-style:italic">italique</span></p>' +
        '<ul><li><p>un</p></li><li><p>deux</p></li></ul></b>',
    );
    expect(domToMarkdown(docs)).toBe("## Titre\n\n**Gras** et _italique_\n\n- un\n- deux");
  });

  it("drops scripts, images and unsafe links", () => {
    const pasted = html('<p>Texte<script>alert(1)</script><img src="x"> <a href="javascript:alert(1)">lien</a></p>');
    expect(domToMarkdown(pasted)).toBe("Texte lien");
  });

  it("keeps a line break as a new paragraph", () => {
    expect(domToMarkdown(html("<p>Ligne une<br>Ligne deux</p>"))).toBe("Ligne une\n\nLigne deux");
  });
});

describe("normalizeHref", () => {
  it("completes addresses and refuses the rest", () => {
    expect(normalizeHref("uca.ac.ma/fr")).toBe("https://uca.ac.ma/fr");
    expect(normalizeHref("nom@uca.ac.ma")).toBe("mailto:nom@uca.ac.ma");
    expect(normalizeHref("javascript:alert(1)")).toBeNull();
    expect(normalizeHref("du texte")).toBeNull();
  });
});
