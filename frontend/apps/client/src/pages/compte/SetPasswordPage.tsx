import { useEffect, useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, inputClass, useFieldErrors } from "@/components/espace/form";
import { authApi } from "@/lib/centres-api";
import { AuthLayout } from "./AuthLayout";

const regles = [
  { label: "10 caractères minimum", test: (p: string) => p.length >= 10 },
  { label: "une majuscule et une minuscule", test: (p: string) => /[a-z]/.test(p) && /[A-Z]/.test(p) },
  { label: "un chiffre", test: (p: string) => /\d/.test(p) },
];

/**
 * Sert pour les deux liens reçus par email :
 *  - /creer-mot-de-passe          (invitation après création du compte par l'admin)
 *  - /reinitialiser-mot-de-passe  (mot de passe oublié)
 */
export default function SetPasswordPage({ mode }: { mode: "invitation" | "reinitialisation" }) {
  const [params] = useSearchParams();
  const token = params.get("token") ?? "";
  const email = params.get("email") ?? "";

  const [check, setCheck] = useState<{ valide: boolean; name: string | null } | null>(null);
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<string | null>(null);
  const { errors, handle, clear } = useFieldErrors();

  useEffect(() => {
    if (!token || !email) {
      setCheck({ valide: false, name: null });
      return;
    }
    authApi
      .checkToken(token, email)
      .then((res) => setCheck({ valide: res.valide, name: res.name }))
      .catch(() => setCheck({ valide: false, name: null }));
  }, [token, email]);

  const reglesOk = regles.every((r) => r.test(password));

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    clear();
    setBusy(true);
    try {
      const res = await authApi.reset({ token, email, password, password_confirmation: confirmation });
      setDone(res.message);
    } catch (error) {
      handle(error);
    } finally {
      setBusy(false);
    }
  };

  const title = mode === "invitation" ? "Créer votre mot de passe" : "Nouveau mot de passe";

  if (check === null) {
    return (
      <AuthLayout title={title}>
        <p className="text-sm text-muted-foreground">Vérification du lien…</p>
      </AuthLayout>
    );
  }

  if (!check.valide && !done) {
    return (
      <AuthLayout title="Lien expiré ou invalide">
        <p className="text-sm text-muted-foreground">
          Ce lien n’est plus valable (il a peut-être déjà été utilisé ou a expiré). Demandez un nouveau lien : si votre
          compte n’a jamais été activé, une nouvelle invitation vous sera envoyée.
        </p>
        <Button asChild className="mt-5 w-full">
          <Link to="/mot-de-passe-oublie">Recevoir un nouveau lien</Link>
        </Button>
      </AuthLayout>
    );
  }

  if (done) {
    return (
      <AuthLayout title={mode === "invitation" ? "Compte activé" : "Mot de passe modifié"}>
        <p className="rounded-lg bg-emerald-50 p-4 text-sm text-emerald-900">{done}</p>
        <Button asChild className="mt-5 w-full">
          <Link to={`/connexion?email=${encodeURIComponent(email)}`}>Se connecter</Link>
        </Button>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title={title}
      subtitle={
        <>
          {check.name ? <>Bonjour {check.name}. </> : null}
          Compte : <strong>{email}</strong>
        </>
      }
    >
      <form className="space-y-4" onSubmit={submit}>
        <Field label="Mot de passe" error={errors.password ?? errors.token}>
          <input
            className={inputClass}
            type="password"
            autoComplete="new-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </Field>
        <ul className="space-y-1 text-xs">
          {regles.map((r) => {
            const ok = r.test(password);
            return (
              <li key={r.label} className={ok ? "flex items-center gap-1.5 text-emerald-700" : "flex items-center gap-1.5 text-muted-foreground"}>
                {ok ? <Check className="size-3.5" /> : <X className="size-3.5" />} {r.label}
              </li>
            );
          })}
        </ul>
        <Field
          label="Confirmer le mot de passe"
          error={confirmation && confirmation !== password ? "Les deux mots de passe ne correspondent pas." : undefined}
        >
          <input
            className={inputClass}
            type="password"
            autoComplete="new-password"
            required
            value={confirmation}
            onChange={(e) => setConfirmation(e.target.value)}
          />
        </Field>
        <Button type="submit" className="w-full" disabled={busy || !reglesOk || password !== confirmation}>
          {busy ? "Enregistrement…" : mode === "invitation" ? "Activer mon compte" : "Enregistrer"}
        </Button>
      </form>
    </AuthLayout>
  );
}
