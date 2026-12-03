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

/** "2 centres", "1 axe": the count and its noun, never split across lines. */
export function compte(n: number, singulier: string, pluriel = `${singulier}s`) {
  return `${n}\u00a0${n > 1 ? pluriel : singulier}`;
}
