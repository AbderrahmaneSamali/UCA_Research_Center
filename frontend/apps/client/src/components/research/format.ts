import { nomComplet } from "../../lib/centres-api";

/*
 * Names are typed by many people: "SAID AZZIOUI", "Hassan KAMIL",
 * "monia alazali". The public page shows them one way: each word with a
 * capital first letter. A word typed in mixed case on purpose ("McKenzie")
 * is left as it is.
 */
function casseMot(part: string) {
  if (!part || /^[-’']$/.test(part)) return part;
  const upper = part === part.toLocaleUpperCase("fr");
  const lower = part === part.toLocaleLowerCase("fr");
  if (!upper && !lower) return part;
  const l = part.toLocaleLowerCase("fr");
  return l.charAt(0).toLocaleUpperCase("fr") + l.slice(1);
}

export function casseNom(value: string | null | undefined) {
  return (value ?? "")
    .trim()
    .replace(/\s+/g, " ")
    .split(" ")
    .map((word) => word.split(/([-’'])/).map(casseMot).join(""))
    .join(" ");
}

export function nomAffiche(p: { prenom?: string | null; nom?: string | null }) {
  return casseNom(nomComplet(p));
}

/** How a director's name reads on the site: "Said Rakrak", even when typed in capitals. */
export function nomDirecteur(p: { prenom: string | null; nom: string }) {
  return p.prenom ? nomAffiche(p) : casseNom(p.nom);
}

/** "SR" for Said Rakrak; first and last word when only the full name is known. */
export function initialesDirecteur(p: { prenom: string | null; nom: string }) {
  const mots = (p.prenom ? [p.prenom, p.nom] : p.nom.split(/\s+/)).filter(Boolean);
  const lettres = mots.length > 1 ? [mots[0], mots[mots.length - 1]] : mots;
  return lettres.map((mot) => mot.charAt(0).toLocaleUpperCase("fr")).join("");
}

/** The word that agrees with a count: accord(1, "publié") → "publié", accord(3, "publié") → "publiés". */
export function accord(n: number, singulier: string, pluriel = `${singulier}s`) {
  return n > 1 ? pluriel : singulier;
}

/**
 * "2 centres", "1 axe", "0 annonce": the count and its noun, never split
 * across lines. Counts come from the database and change all the time, so
 * every visible count goes through here rather than a fixed plural.
 */
export function compte(n: number, singulier: string, pluriel = `${singulier}s`) {
  return `${n}\u00a0${accord(n, singulier, pluriel)}`;
}

/** The centre's short name: its acronym when it has one. */
export function nomCourt(c: { nom: string; acronyme?: string | null }) {
  return c.acronyme?.trim() || c.nom;
}

/**
 * Keywords for the theme filters, so they reflect the whole network rather
 * than the first centre in the list: the keywords shared by the most centres
 * first; among equals, each centre's first keyword, then each centre's
 * second, and so on, so every centre is represented.
 */
export function themesFrequents(listes: string[][], limite: number) {
  const vus = new Map<string, { libelle: string; n: number; rang: number; ordre: number }>();
  for (const liste of listes) {
    [...new Set(liste.map((m) => m.trim()).filter(Boolean))].forEach((brut, rang) => {
      const cle = brut.toLocaleLowerCase("fr");
      const entree = vus.get(cle);
      if (entree) {
        entree.n += 1;
        entree.rang = Math.min(entree.rang, rang);
      } else {
        vus.set(cle, { libelle: brut, n: 1, rang, ordre: vus.size });
      }
    });
  }
  return [...vus.values()]
    .sort((a, b) => b.n - a.n || a.rang - b.rang || a.ordre - b.ordre)
    .slice(0, limite)
    .map((e) => e.libelle);
}

/** The item after the current one, wrapping round; nothing when there is no other item. */
export function suivant<T>(liste: T[], estCourant: (item: T) => boolean): T | undefined {
  if (liste.length < 2) return undefined;
  return liste[(liste.findIndex(estCourant) + 1) % liste.length];
}
