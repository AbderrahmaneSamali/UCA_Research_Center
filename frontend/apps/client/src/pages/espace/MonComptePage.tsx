import { useState, type FormEvent } from "react";
import { Check, KeyRound, X } from "lucide-react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { EspaceLayout, PageTitle } from "@/components/espace/EspaceLayout";
import { Field, inputClass, useFieldErrors } from "@/components/espace/form";
import { nomCourt } from "@/components/research/format";
import { useCentresAuth } from "@/hooks/useCentresAuth";
import { authApi, formatDate } from "@/lib/centres-api";
import { LIBELLES_REGLES, REGLES_MOT_DE_PASSE, respecteLesRegles } from "@/lib/mot-de-passe";

const carte = "rounded-xl border border-[var(--line)] bg-[var(--surface)] p-5 sm:p-6";

/** The signed-in person's account: who they are and their password. */
export default function MonComptePage() {
  const { user } = useCentresAuth();
  const [actuel, setActuel] = useState("");
  const [nouveau, setNouveau] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [busy, setBusy] = useState(false);
  const { errors, handle, clear } = useFieldErrors();

  const valide = actuel !== "" && respecteLesRegles(nouveau) && nouveau === confirmation;

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    clear();
    setBusy(true);
    try {
      const res = await authApi.changePassword({
        current_password: actuel,
        password: nouveau,
        password_confirmation: confirmation,
      });
      toast.success(res.message);
      setActuel("");
      setNouveau("");
      setConfirmation("");
    } catch (error) {
      handle(error);
    } finally {
      setBusy(false);
    }
  };

  if (!user) return null;

  return (
    <EspaceLayout>
      <PageTitle title="Mon compte" subtitle="Vos informations de connexion et votre mot de passe." />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] lg:items-start">
        <section className={carte} aria-labelledby="compte-infos">
          <h2 id="compte-infos" className="font-heading text-lg font-medium text-[var(--ink)]">
            Informations
          </h2>
          <dl className="mt-4 space-y-3 text-sm">
            <div>
              <dt className="text-xs font-medium uppercase tracking-[0.08em] text-muted-foreground">Nom</dt>
              <dd className="mt-0.5 text-[var(--ink)]">{user.name}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium uppercase tracking-[0.08em] text-muted-foreground">Adresse e-mail de connexion</dt>
              <dd className="mt-0.5 break-all text-[var(--ink)]">{user.email}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium uppercase tracking-[0.08em] text-muted-foreground">Rôle</dt>
              <dd className="mt-0.5 text-[var(--ink)]">{user.role === "admin" ? "Administrateur" : "Responsable de centre"}</dd>
            </div>
            {user.role === "responsable" ? (
              <div>
                <dt className="text-xs font-medium uppercase tracking-[0.08em] text-muted-foreground">
                  {user.centres.length > 1 ? "Centres" : "Centre"}
                </dt>
                <dd className="mt-0.5 text-[var(--ink)]">
                  {user.centres.length === 0 ? (
                    <span className="text-muted-foreground">Aucun centre pour l’instant</span>
                  ) : (
                    <ul className="space-y-1">
                      {user.centres.map((c) => (
                        <li key={c.id}>
                          <Link className="text-[var(--deep-clay)] underline-offset-4 hover:underline" to={`/espace-centre/${c.id}`}>
                            {nomCourt(c)}
                          </Link>
                          {c.acronyme && !c.nom.includes(c.acronyme) ? <span className="text-muted-foreground"> · {c.nom}</span> : null}
                        </li>
                      ))}
                    </ul>
                  )}
                </dd>
              </div>
            ) : null}
            {user.password_set_at ? (
              <div>
                <dt className="text-xs font-medium uppercase tracking-[0.08em] text-muted-foreground">Mot de passe défini le</dt>
                <dd className="mt-0.5 text-[var(--ink)]">{formatDate(user.password_set_at)}</dd>
              </div>
            ) : null}
          </dl>
          <p className="mt-5 border-t border-[var(--line)] pt-4 text-xs leading-relaxed text-muted-foreground">
            Pour changer de nom ou d’adresse e-mail, ou pour recevoir d’autres centres, adressez-vous à l’administration du portail.
          </p>
        </section>

        <section className={carte} aria-labelledby="compte-mdp">
          <h2 id="compte-mdp" className="flex items-center gap-2 font-heading text-lg font-medium text-[var(--ink)]">
            <KeyRound className="size-4 text-[var(--deep-clay)]" aria-hidden="true" /> Changer de mot de passe
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Remplacez le mot de passe reçu par e-mail par un mot de passe de votre choix. Vos autres sessions seront fermées.
          </p>
          <form className="mt-5 space-y-4" onSubmit={submit}>
            <Field label="Mot de passe actuel" required error={errors.current_password}>
              <input
                className={inputClass}
                type="password"
                autoComplete="current-password"
                required
                value={actuel}
                onChange={(e) => setActuel(e.target.value)}
              />
            </Field>
            <Field label="Nouveau mot de passe" required error={errors.password}>
              <input
                className={inputClass}
                type="password"
                autoComplete="new-password"
                required
                value={nouveau}
                onChange={(e) => setNouveau(e.target.value)}
              />
            </Field>
            <ul className="space-y-1 text-xs" aria-label="Règles du mot de passe">
              {REGLES_MOT_DE_PASSE.map((test, i) => {
                const ok = test(nouveau);
                return (
                  <li key={LIBELLES_REGLES[i]} className={ok ? "flex items-center gap-1.5 text-emerald-700" : "flex items-center gap-1.5 text-muted-foreground"}>
                    {ok ? <Check className="size-3.5" aria-hidden="true" /> : <X className="size-3.5" aria-hidden="true" />} {LIBELLES_REGLES[i]}
                    <span className="sr-only">{ok ? " : respecté" : " : manquant"}</span>
                  </li>
                );
              })}
            </ul>
            <Field
              label="Confirmer le nouveau mot de passe"
              required
              error={confirmation && confirmation !== nouveau ? "Les deux mots de passe ne correspondent pas." : undefined}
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
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-1">
              <Button type="submit" disabled={busy || !valide}>
                {busy ? "Enregistrement…" : "Changer le mot de passe"}
              </Button>
              <span className="text-xs text-muted-foreground">
                Mot de passe actuel oublié ?{" "}
                <Link to="/mot-de-passe-oublie" className="text-[var(--deep-clay)] underline-offset-4 hover:underline">
                  Recevoir un lien par e-mail
                </Link>
              </span>
            </div>
          </form>
        </section>
      </div>
    </EspaceLayout>
  );
}
