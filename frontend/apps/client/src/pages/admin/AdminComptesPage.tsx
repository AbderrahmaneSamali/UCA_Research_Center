import { cn } from "@/lib/utils";
import { useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { MailPlus, Pencil, Search, Trash2, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ConfirmAction, FormDialog } from "@/components/espace/dialogs";
import { EspaceLayout, PageTitle } from "@/components/espace/EspaceLayout";
import { EmptyState, Field, inputClass, notifyError, useFieldErrors } from "@/components/espace/form";
import { useCentresAuth } from "@/hooks/useCentresAuth";
import { nomCourt } from "@/components/research/format";
import { adminApi, formatDate, type CurrentUser, type Role } from "@/lib/centres-api";
import { EnvoiIdentifiantsDialog } from "./EnvoiIdentifiantsDialog";

type UserForm = { name: string; email: string; telephone: string; role: Role; centre_ids: number[]; is_active: boolean; envoyer_acces: boolean };
const vide: UserForm = { name: "", email: "", telephone: "", role: "responsable", centre_ids: [], is_active: true, envoyer_acces: true };

const etats: Record<CurrentUser["etat"], { label: string; cls: string }> = {
  actif: { label: "Actif", cls: "bg-emerald-50 text-emerald-800" },
  invitation_en_attente: { label: "Sans mot de passe", cls: "bg-amber-50 text-amber-800" },
  desactive: { label: "Désactivé", cls: "bg-stone-100 text-stone-600" },
};

export default function AdminComptesPage() {
  const { user: moi } = useCentresAuth();
  const queryClient = useQueryClient();
  const [q, setQ] = useState("");
  const [role, setRole] = useState<Role | "">("");
  const { data, isLoading } = useQuery({ queryKey: ["admin", "users", "all"], queryFn: () => adminApi.users() });
  const { data: centres } = useQuery({ queryKey: ["admin", "centres", undefined], queryFn: () => adminApi.centres() });

  const [editing, setEditing] = useState<CurrentUser | "new" | null>(null);
  const [envoiGroupe, setEnvoiGroupe] = useState(false);
  const [form, setForm] = useState<UserForm>(vide);
  const [busy, setBusy] = useState(false);
  const { errors, handle, clear } = useFieldErrors();

  const enAttente = (data?.data ?? []).filter((u) => u.etat === "invitation_en_attente");
  const users = (data?.data ?? []).filter(
    (u) =>
      (!role || u.role === role) &&
      `${u.name} ${u.email}`.toLocaleLowerCase("fr").includes(q.toLocaleLowerCase("fr")),
  );

  const refresh = () => queryClient.invalidateQueries({ queryKey: ["admin"] });

  const ouvrir = (u: CurrentUser | "new") => {
    clear();
    setEditing(u);
    setForm(
      u === "new"
        ? vide
        : {
            name: u.name,
            email: u.email,
            telephone: u.telephone ?? "",
            role: u.role,
            centre_ids: u.centres.map((c) => c.id),
            is_active: u.is_active,
            envoyer_acces: false,
          },
    );
  };

  const save = async (event: FormEvent) => {
    event.preventDefault();
    if (!editing) return;
    clear();
    setBusy(true);
    const { envoyer_acces, ...champs } = form;
    const payload = {
      ...champs,
      telephone: form.telephone || null,
      centre_ids: form.centre_ids,
    };
    try {
      const res =
        editing === "new"
          ? await adminApi.createUser({ ...payload, envoyer_acces })
          : await adminApi.updateUser(editing.id, payload);
      toast.success(res.message);
      setEditing(null);
      await refresh();
    } catch (error) {
      handle(error);
    } finally {
      setBusy(false);
    }
  };

  const run = async (fn: () => Promise<{ message: string }>) => {
    try {
      const res = await fn();
      toast.success(res.message);
      await refresh();
    } catch (error) {
      notifyError(error);
    }
  };

  return (
    <EspaceLayout>
      <PageTitle
        title="Comptes"
        subtitle="Un compte reçoit par e-mail son adresse de connexion et un mot de passe généré automatiquement, au moment que vous choisissez."
        actions={
          <>
            {enAttente.length > 0 ? (
              <Button variant="outline" onClick={() => setEnvoiGroupe(true)}>
                <MailPlus /> Envoyer les identifiants ({enAttente.length})
              </Button>
            ) : null}
            <Button onClick={() => ouvrir("new")}>
              <UserPlus /> Créer un compte
            </Button>
          </>
        }
      />

      <div className="mb-4 flex flex-wrap gap-3">
        <label className="relative w-full max-w-xs">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <input className={cn(inputClass, "pl-9")} type="search" aria-label="Rechercher un compte" placeholder="Nom ou e-mail…" value={q} onChange={(e) => setQ(e.target.value)} />
        </label>
        <select className={cn(inputClass, "w-auto")} aria-label="Filtrer par rôle" value={role} onChange={(e) => setRole(e.target.value as Role | "")}>
          <option value="">Tous les rôles</option>
          <option value="responsable">Responsables</option>
          <option value="admin">Administrateurs</option>
        </select>
      </div>

      {isLoading ? (
        <p className="text-sm text-muted-foreground">Chargement des comptes…</p>
      ) : users.length === 0 ? (
        <EmptyState>{q || role ? "Aucun compte ne correspond à ces critères." : "Aucun compte."}</EmptyState>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-[var(--line)] bg-[var(--surface)]">
          <table className="w-full text-sm">
            <thead className="bg-[var(--paper)] text-left text-xs uppercase tracking-wide text-muted-foreground">
              <tr>
                <th className="px-4 py-3">Nom</th>
                <th className="px-4 py-3">Rôle</th>
                <th className="px-4 py-3">Centres</th>
                <th className="px-4 py-3">État</th>
                <th className="px-4 py-3">Dernière connexion</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id} className="border-t border-[var(--soft-line)]">
                  <td className="px-4 py-3">
                    <span className="font-medium text-[var(--ink)]">{u.name}</span>
                    <span className="block text-xs text-muted-foreground">{u.email}</span>
                  </td>
                  <td className="px-4 py-3">{u.role === "admin" ? "Administrateur" : "Responsable"}</td>
                  <td className="px-4 py-3 text-xs">
                    {u.role === "admin" ? (
                      <>
                        Tous
                        {u.centres.length > 0 ? (
                          <span className="block text-muted-foreground">Responsable de {u.centres.map((c) => nomCourt(c)).join(", ")}</span>
                        ) : null}
                      </>
                    ) : u.centres.length === 0 ? (
                      <span className="text-amber-700">Aucun</span>
                    ) : (
                      u.centres.map((c) => nomCourt(c)).join(", ")
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2 py-0.5 text-xs ${etats[u.etat].cls}`}>{etats[u.etat].label}</span>
                    {u.invitation_sent_at ? (
                      <span className="block pt-1 text-xs text-muted-foreground">Identifiants envoyés le {formatDate(u.invitation_sent_at)}</span>
                    ) : null}
                  </td>
                  <td className="px-4 py-3 text-xs text-muted-foreground">{formatDate(u.last_login_at, true)}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-right">
                    {u.etat === "invitation_en_attente" ? (
                      <ConfirmAction
                        title={`Envoyer ses identifiants à ${u.name} ?`}
                        description={`Un e-mail part vers ${u.email} avec son adresse de connexion et un mot de passe généré pour ce compte.`}
                        confirmLabel="Envoyer l’e-mail"
                        onConfirm={() => run(() => adminApi.envoyerAcces(u.id))}
                        trigger={
                          <Button size="sm" variant="ghost">
                            <MailPlus /> Envoyer les identifiants
                          </Button>
                        }
                      />
                    ) : null}
                    <Button size="icon-sm" variant="ghost" aria-label={`Modifier le compte de ${u.name}`} onClick={() => ouvrir(u)}>
                      <Pencil />
                    </Button>
                    {u.id !== moi?.id ? (
                      <ConfirmAction
                        title={`Supprimer le compte de ${u.name} ?`}
                        description="La personne ne pourra plus se connecter. Les fiches et les annonces de ses centres sont conservées. Pour suspendre l’accès sans supprimer le compte, décochez « Compte actif » dans sa modification."
                        confirmLabel="Supprimer le compte"
                        destructive
                        onConfirm={() => run(() => adminApi.deleteUser(u.id))}
                        trigger={
                          <Button size="icon-sm" variant="ghost" aria-label={`Supprimer le compte de ${u.name}`} className="text-red-700">
                            <Trash2 />
                          </Button>
                        }
                      />
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <FormDialog
        open={editing !== null}
        onOpenChange={(o) => !o && setEditing(null)}
        title={editing === "new" ? "Créer un compte" : "Modifier le compte"}
        description={editing === "new" ? "Aucun mot de passe à saisir : un mot de passe sûr est généré et envoyé par e-mail avec l’adresse de connexion, maintenant ou plus tard." : undefined}
      >
        <form className="space-y-4" onSubmit={save}>
          <Field label="Nom complet" required error={errors.name}>
            <input className={inputClass} required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </Field>
          <Field label="Adresse e-mail" required hint="Adresse de l’Université, se terminant par @uca.ac.ma." error={errors.email}>
            <input
              className={inputClass}
              type="email"
              required
              placeholder="prenom.nom@uca.ac.ma"
              pattern=".+@uca\.ac\.ma"
              title="Adresse se terminant par @uca.ac.ma"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </Field>
          <Field label="Téléphone" error={errors.telephone}>
            <input className={inputClass} value={form.telephone} onChange={(e) => setForm({ ...form, telephone: e.target.value })} />
          </Field>
          <Field label="Rôle" required error={errors.role}>
            <select className={inputClass} value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as Role })}>
              <option value="responsable">Responsable de centre</option>
              <option value="admin">Administrateur</option>
            </select>
          </Field>
          <fieldset className="space-y-2">
            <legend className="text-sm font-medium">
              {form.role === "admin" ? "Centres dont la personne est aussi responsable" : "Centres gérés"}
            </legend>
            {form.role === "admin" ? (
              <p className="text-xs text-muted-foreground">
                Facultatif. Un administrateur peut déjà modifier tous les centres ; cochez ceux dont il est responsable pour qu’il reçoive leurs e-mails et les retrouve dans « Mes centres ».
              </p>
            ) : null}
            <div className="max-h-48 space-y-1 overflow-y-auto rounded-md border border-input bg-white p-2">
              {(centres?.data ?? []).map((c) => (
                <label key={c.id} className="flex items-center gap-2 rounded px-2 py-1 text-sm hover:bg-muted">
                  <input
                    type="checkbox"
                    checked={form.centre_ids.includes(c.id)}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        centre_ids: e.target.checked ? [...form.centre_ids, c.id] : form.centre_ids.filter((x) => x !== c.id),
                      })
                    }
                  />
                  {c.acronyme ? `${c.acronyme} — ` : ""}
                  {c.nom}
                </label>
              ))}
              {(centres?.data ?? []).length === 0 ? <p className="p-2 text-xs text-muted-foreground">Aucun centre. Créez-en un dans « Centres ».</p> : null}
            </div>
          </fieldset>
          {editing === "new" ? (
            <label className="flex items-start gap-2 text-sm">
              <input
                type="checkbox"
                className="mt-0.5"
                checked={form.envoyer_acces}
                onChange={(e) => setForm({ ...form, envoyer_acces: e.target.checked })}
              />
              <span>
                Envoyer les identifiants par e-mail maintenant
                <span className="block text-xs text-muted-foreground">
                  Décochez pour créer le compte sans rien envoyer ; vous enverrez les identifiants plus tard, un par un ou en groupe.
                </span>
              </span>
            </label>
          ) : null}
          {editing !== "new" && editing?.id !== moi?.id ? (
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={form.is_active} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} />
              Compte actif (décochez pour suspendre l’accès)
            </label>
          ) : null}
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setEditing(null)}>
              Annuler
            </Button>
            <Button type="submit" disabled={busy}>
              {busy
                ? "Enregistrement…"
                : editing === "new"
                  ? form.envoyer_acces
                    ? "Créer et envoyer les identifiants"
                    : "Créer le compte"
                  : "Enregistrer"}
            </Button>
          </div>
        </form>
      </FormDialog>

      <EnvoiIdentifiantsDialog comptes={enAttente} open={envoiGroupe} onOpenChange={setEnvoiGroupe} onSent={refresh} />
    </EspaceLayout>
  );
}
