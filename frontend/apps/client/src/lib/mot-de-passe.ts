/**
 * Password rules, the same as the backend's (Password::defaults): checked as
 * the person types so they see what is missing before sending the form.
 * Order matches the labels in messages.ts (auth.rules).
 */
export const REGLES_MOT_DE_PASSE: ((motDePasse: string) => boolean)[] = [
  (p) => p.length >= 10,
  (p) => /[a-z]/.test(p) && /[A-Z]/.test(p),
  (p) => /\d/.test(p),
];

export const LIBELLES_REGLES = ["10 caractères minimum", "une majuscule et une minuscule", "un chiffre"];

export function respecteLesRegles(motDePasse: string) {
  return REGLES_MOT_DE_PASSE.every((test) => test(motDePasse));
}
