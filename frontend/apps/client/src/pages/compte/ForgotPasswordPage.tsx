import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Field, inputClass, useFieldErrors } from "@/components/espace/form";
import { authApi } from "@/lib/centres-api";
import { AuthLayout } from "./AuthLayout";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const { errors, handle, clear } = useFieldErrors();

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    clear();
    setBusy(true);
    try {
      const res = await authApi.forgot(email.trim());
      setMessage(res.message);
    } catch (error) {
      handle(error);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout
      title="Mot de passe oublié"
      subtitle="Indiquez votre adresse : vous recevrez un lien pour choisir un nouveau mot de passe. Si votre compte n’a jamais été activé, une nouvelle invitation vous sera envoyée."
    >
      {message ? (
        <div className="space-y-4">
          <p className="rounded-lg bg-emerald-50 p-4 text-sm text-emerald-900">{message}</p>
          <Link to="/connexion" className="text-sm text-[var(--deep-clay)] hover:underline">
            Retour à la connexion
          </Link>
        </div>
      ) : (
        <form className="space-y-4" onSubmit={submit}>
          <Field label="Adresse email" error={errors.email}>
            <input className={inputClass} type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          </Field>
          <Button type="submit" className="w-full" disabled={busy}>
            {busy ? "Envoi…" : "Recevoir le lien"}
          </Button>
          <p className="text-center text-sm">
            <Link to="/connexion" className="text-muted-foreground hover:underline">
              Retour à la connexion
            </Link>
          </p>
        </form>
      )}
    </AuthLayout>
  );
}
