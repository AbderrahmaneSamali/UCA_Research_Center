import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it } from "vitest";
import { LanguageSwitch } from "../components/research/SiteChrome";
import { FrancaisSeulement, LangueProvider, useLangue, useLangueDocument } from "./i18n";
import { en, fr } from "./messages";

function Sonde() {
  const { t, langue } = useLangue();
  useLangueDocument(langue);
  return <p data-testid="sonde">{`${t.chrome.news} · ${t.counts.centres(0)} · ${t.counts.centres(2)}`}</p>;
}

function monter(children = <Sonde />) {
  return render(
    <MemoryRouter>
      <LangueProvider>
        <LanguageSwitch />
        {children}
      </LangueProvider>
    </MemoryRouter>,
  );
}

afterEach(() => {
  cleanup();
  window.localStorage.clear();
  window.history.replaceState(null, "", "/");
  document.documentElement.lang = "";
});

describe("language switch", () => {
  it("starts in French and switches to English, remembering the choice", () => {
    monter();
    expect(screen.getByTestId("sonde").textContent).toBe("Actualités · 0 centre · 2 centres");
    expect(document.documentElement.lang).toBe("fr");

    fireEvent.click(screen.getByRole("button", { name: "English" }));

    expect(screen.getByTestId("sonde").textContent).toBe("News · 0 centres · 2 centres");
    expect(screen.getByRole("button", { name: "English" }).getAttribute("aria-pressed")).toBe("true");
    expect(document.documentElement.lang).toBe("en");
    expect(window.localStorage.getItem("uca:langue")).toBe("en");
  });

  it("opens in English from a ?lang=en link", () => {
    window.history.replaceState(null, "", "/?lang=en");
    monter();
    expect(screen.getByTestId("sonde").textContent?.startsWith("News")).toBe(true);
  });

  it("keeps French-only screens in French, without the switch", () => {
    window.localStorage.setItem("uca:langue", "en");
    monter(
      <FrancaisSeulement>
        <LanguageSwitch />
        <Sonde />
      </FrancaisSeulement>,
    );
    // Only the provider's own switch is present; the French-only one renders nothing.
    expect(screen.getAllByRole("group")).toHaveLength(1);
    expect(screen.getByTestId("sonde").textContent?.startsWith("Actualités")).toBe(true);
  });
});

describe("dictionaries", () => {
  it("give English the same entries as French", () => {
    const cles = (o: object, prefixe = ""): string[] =>
      Object.entries(o).flatMap(([k, v]) =>
        v && typeof v === "object" && !Array.isArray(v) ? cles(v, `${prefixe}${k}.`) : [`${prefixe}${k}`],
      );
    expect(cles(en).sort()).toEqual(cles(fr).sort());
  });
});
