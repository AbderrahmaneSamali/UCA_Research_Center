import { useEffect, useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, inputClass, useFieldErrors } from "@/components/espace/form";
import { authApi } from "@/lib/centres-api";
import { useLangue } from "@/lib/i18n";
import { AuthLayout } from "./AuthLayout";

/** Same rules as the backend; labels come from the dictionary, in this order. */
const regles = [
  (p: string) => p.length >= 10,
  (p: string) => /[a-z]/.test(p) && /[A-Z]/.test(p),
  (p: string) => /\d/.test(p),
];

/**
 * Sert pour les deux liens reçus par email :
 *  - /creer-mot-de-passe          (invitation après création du compte par l'admin)
 *  - /reinitialiser-mot-de-passe  (mot de passe oublié)
 */
export default function SetPasswordPage({ mode }: { mode: "invitation" | "reinitialisation" }) {
  const [params] = useSearchParams();
  const { t } = useLangue();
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

  const reglesOk = regles.every((test) => test(password));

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

  const title = mode === "invitation" ? t.auth.createTitle : t.auth.resetTitle;

  if (check === null) {
    return (
      <AuthLayout title={title}>
        <p className="text-sm text-muted-foreground">{t.auth.checkingLink}</p>
      </AuthLayout>
    );
  }

  if (!check.valide && !done) {
    return (
      <AuthLayout title={t.auth.invalidTitle}>
        <p className="text-sm text-muted-foreground">{t.auth.invalidText}</p>
        <Button asChild className="mt-5 w-full">
          <Link to="/mot-de-passe-oublie">{t.auth.newLink}</Link>
        </Button>
      </AuthLayout>
    );
  }

  if (done) {
    return (
      <AuthLayout title={mode === "invitation" ? t.auth.activatedTitle : t.auth.changedTitle}>
        <p className="rounded-lg bg-emerald-50 p-4 text-sm text-emerald-900">{done}</p>
        <Button asChild className="mt-5 w-full">
          <Link to={`/connexion?email=${encodeURIComponent(email)}`}>{t.auth.signIn}</Link>
        </Button>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title={title}
      subtitle={
        <>
          {check.name ? t.auth.hello(check.name) : null}
          {t.auth.account}
          <strong>{email}</strong>
        </>
      }
    >
      <form className="space-y-4" onSubmit={submit}>
        <Field label={t.auth.password} error={errors.password ?? errors.token}>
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
          {regles.map((test, i) => {
            const ok = test(password);
            const label = t.auth.rules[i];
            return (
              <li key={label} className={ok ? "flex items-center gap-1.5 text-emerald-700" : "flex items-center gap-1.5 text-muted-foreground"}>
                {ok ? <Check className="size-3.5" aria-hidden="true" /> : <X className="size-3.5" aria-hidden="true" />} {label}
              </li>
            );
          })}
        </ul>
        <Field
          label={t.auth.confirm}
          error={confirmation && confirmation !== password ? t.auth.mismatch : undefined}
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
          {busy ? t.auth.saving : mode === "invitation" ? t.auth.activate : t.auth.save}
        </Button>
      </form>
    </AuthLayout>
  );
}
