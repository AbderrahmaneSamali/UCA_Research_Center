/**
 * Signed-in sessions end after 2 hours without any activity. The server
 * refuses a token unused for that long (config/sanctum.php, "inactivite");
 * the browser also signs out an open but idle tab, so a forgotten window on
 * a shared computer does not stay open on the espace.
 *
 * The time of the last activity is kept in localStorage, so every tab of
 * the portal shares it: working in one tab keeps the others signed in.
 */

export const INACTIVITE_MS = 2 * 60 * 60 * 1000;
/** A warning appears this long before the sign-out. */
export const AVERTISSEMENT_MS = 2 * 60 * 1000;
/** Fired when the server refuses the token (expired or revoked session). */
export const SESSION_EXPIREE = "uca-centres:session-expiree";

const CLE = "uca-centres-derniere-activite";
/** localStorage is written at most this often while the person is active. */
const ECRITURE_MS = 15 * 1000;

let memoire = 0;

export function derniereActivite(): number {
  try {
    const valeur = Number(localStorage.getItem(CLE));
    if (Number.isFinite(valeur) && valeur > memoire) return valeur;
  } catch {
    // storage unavailable: memory only
  }
  return memoire;
}

export function noterActivite(maintenant = Date.now(), force = false) {
  if (!force && maintenant - memoire < ECRITURE_MS) return;
  memoire = maintenant;
  try {
    localStorage.setItem(CLE, String(maintenant));
  } catch {
    // storage unavailable: memory only
  }
}

export function oublierActivite() {
  memoire = 0;
  try {
    localStorage.removeItem(CLE);
  } catch {
    // storage unavailable
  }
}

/** Milliseconds left before the idle sign-out (0 when already due). */
export function tempsRestant(maintenant = Date.now()): number {
  const derniere = derniereActivite();
  if (!derniere) return INACTIVITE_MS;
  return Math.max(0, derniere + INACTIVITE_MS - maintenant);
}
