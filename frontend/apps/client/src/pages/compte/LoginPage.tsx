import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Field, inputClass, useFieldErrors } from "@/components/espace/form";
import { espaceHome, useCentresAuth } from "@/hooks/useCentresAuth";
import { AuthLayout } from "./AuthLayout";

export default function LoginPage() {
  const { login, user, loading } = useCentresAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [email, setEmail] = useState(params.get("email") ?? "");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const { errors, handle, clear } = useFieldErrors();

  useEffect(() => {
    if (!loading && user) navigate(params.get("redirect") || espaceHome(user), { replace: true });
  }, [loading, user, navigate, params]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    clear();
    setBusy(true);
    try {
      const me = await login(email.trim(), password);
      navigate(params.get("redirect") || espaceHome(me), { replace: true });
    } catch (error) {
      handle(error);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout title="Connexion" subtitle="Espace des responsables de centres et de l’administration.">
      <form className="space-y-4" onSubmit={submit}>
        <Field label="Adresse email" error={errors.email}>
          <input
            className={inputClass}
            type="email"
            autoComplete="username"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </Field>
        <Field label="Mot de passe" error={errors.password}>
          <input
            className={inputClass}
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </Field>
        <Button type="submit" className="w-full" disabled={busy}>
          {busy ? "Connexion…" : "Se connecter"}
        </Button>
        <p className="text-center text-sm">
          <Link to="/mot-de-passe-oublie" className="text-[var(--deep-clay)] underline-offset-4 hover:underline">
            Mot de passe oublié ?
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
}
