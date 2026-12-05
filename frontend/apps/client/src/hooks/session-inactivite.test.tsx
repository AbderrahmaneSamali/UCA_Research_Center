import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { setCentresToken } from "@/lib/api";
import { INACTIVITE_MS, SESSION_EXPIREE, derniereActivite, noterActivite, oublierActivite } from "@/lib/session";
import { CentresAuthProvider, useCentresAuth } from "./useCentresAuth";

const moi = { id: 1, name: "Amina Benali", email: "a.benali@uca.ac.ma", role: "responsable", centres: [] };

let appels: string[] = [];

beforeEach(() => {
  appels = [];
  window.localStorage.clear();
  oublierActivite();
  vi.spyOn(globalThis, "fetch").mockImplementation((input) => {
    const url = String(input);
    appels.push(url);
    if (url.endsWith("/auth/me")) return Promise.resolve(new Response(JSON.stringify({ user: moi }), { status: 200 }));
    return Promise.resolve(new Response(JSON.stringify({ message: "ok" }), { status: 200 }));
  });
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  setCentresToken("");
  oublierActivite();
});

function Qui() {
  const { user, loading } = useCentresAuth();
  if (loading) return <p>Chargement</p>;
  return <p>{user ? `Connecté : ${user.name}` : "Déconnecté"}</p>;
}

async function ouvrirSession(derniere: number) {
  setCentresToken("jeton-de-test");
  noterActivite(derniere, true);
  render(
    <CentresAuthProvider>
      <Qui />
    </CentresAuthProvider>,
  );
}

describe("session de deux heures sans activité", () => {
  it("déconnecte une fenêtre restée ouverte deux heures sans activité", async () => {
    await ouvrirSession(Date.now());
    expect(await screen.findByText("Connecté : Amina Benali")).toBeTruthy();

    // Two hours and a second later, the tab comes back to the front.
    noterActivite(Date.now() - INACTIVITE_MS - 1000, true);
    act(() => {
      document.dispatchEvent(new Event("visibilitychange"));
    });

    expect(await screen.findByText("Déconnecté")).toBeTruthy();
    expect(appels.some((url) => url.endsWith("/auth/logout"))).toBe(true);
  });

  it("toute activité repousse l’échéance", async () => {
    await ouvrirSession(Date.now() - INACTIVITE_MS + 60_000);
    expect(await screen.findByText("Connecté : Amina Benali")).toBeTruthy();

    act(() => {
      window.dispatchEvent(new Event("keydown"));
    });

    expect(Date.now() - derniereActivite()).toBeLessThan(1000);
    expect(screen.getByText("Connecté : Amina Benali")).toBeTruthy();
  });

  it("ne rouvre pas une session laissée plus de deux heures", async () => {
    await ouvrirSession(Date.now() - INACTIVITE_MS - 1000);

    expect(await screen.findByText("Déconnecté")).toBeTruthy();
    expect(appels.some((url) => url.endsWith("/auth/me"))).toBe(false);
  });

  it("quitte l’espace quand le serveur refuse la session", async () => {
    await ouvrirSession(Date.now());
    expect(await screen.findByText("Connecté : Amina Benali")).toBeTruthy();

    act(() => {
      window.dispatchEvent(new Event(SESSION_EXPIREE));
    });

    await waitFor(() => expect(screen.getByText("Déconnecté")).toBeTruthy());
  });
});
