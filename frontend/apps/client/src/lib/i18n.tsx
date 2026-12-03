import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { en, fr, type Messages } from "./messages";

export type Langue = "fr" | "en";

const CLE = "uca:langue";
const DICTIONNAIRES: Record<Langue, Messages> = { fr, en };

type LangueContexte = {
  langue: Langue;
  t: Messages;
  setLangue: (langue: Langue) => void;
  /** False where a page exists in French only: the switch is hidden there. */
  modifiable: boolean;
};

const FRANCAIS_FIXE: LangueContexte = { langue: "fr", t: fr, setLangue: () => {}, modifiable: false };

// Without a provider (tests, French-only screens) everything is French.
const Contexte = createContext<LangueContexte>(FRANCAIS_FIXE);

function estLangue(value: string | null): value is Langue {
  return value === "fr" || value === "en";
}

/** ?lang=en in a shared link wins, then the visitor's last choice, then French. */
function langueInitiale(): Langue {
  if (typeof window === "undefined") return "fr";
  const demandee = new URLSearchParams(window.location.search).get("lang");
  if (estLangue(demandee)) return demandee;
  try {
    const memorisee = window.localStorage.getItem(CLE);
    if (estLangue(memorisee)) return memorisee;
  } catch {
    /* Storage may be unavailable. */
  }
  return "fr";
}

export function LangueProvider({ children }: { children: ReactNode }) {
  const [langue, setLangue] = useState<Langue>(langueInitiale);

  // Remember the language, including one that came from a ?lang= link.
  useEffect(() => {
    try {
      window.localStorage.setItem(CLE, langue);
    } catch {
      /* Storage may be unavailable. */
    }
  }, [langue]);

  const valeur = useMemo<LangueContexte>(
    () => ({ langue, t: DICTIONNAIRES[langue], modifiable: true, setLangue }),
    [langue],
  );

  return <Contexte.Provider value={valeur}>{children}</Contexte.Provider>;
}

/** Wraps screens that exist in French only, such as the managers' preview. */
export function FrancaisSeulement({ children }: { children: ReactNode }) {
  return <Contexte.Provider value={FRANCAIS_FIXE}>{children}</Contexte.Provider>;
}

export function useLangue() {
  return useContext(Contexte);
}

/** Keeps <html lang> in step with the language the screen is shown in. */
export function useLangueDocument(langue: Langue) {
  useEffect(() => {
    document.documentElement.lang = langue;
  }, [langue]);
}
