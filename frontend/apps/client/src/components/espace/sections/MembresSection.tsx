import { useState, type FormEvent } from "react";
import { ExternalLink, FileText, Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { espaceApi, nomComplet, type MembreEdition } from "@/lib/centres-api";
import { ConfirmAction, FormDialog } from "../dialogs";
import { ChoixAvecAutre } from "../ChoixAvecAutre";
import { ETABLISSEMENTS, GRADES, LABORATOIRES } from "@/lib/uca-referentiel";
import { compte } from "@/components/research/format";
import { Consigne, EmptyState, Field, inputClass, notifyError, SectionCard, useFieldErrors } from "../form";
import { ajouterPhoto, AUCUNE_PHOTO, PhotoPersonneField, type ChoixPhoto } from "../PhotoPersonne";
import type { SectionProps } from "./types";

type MembreForm = {
  nom: string;
  prenom: string;
  grade: string;
  etablissement: string;
  laboratoire: string;
  statut: "permanent" | "associe";
  email: string;
  open_research_url: string;
  axe_principal_id: string;
  axes_secondaires: number[];
};

const vide = (axeId?: number): MembreForm => ({
  nom: "",
  prenom: "",
  grade: "",
  etablissement: "",
  laboratoire: "",
  statut: "permanent",
  email: "",
  open_research_url: "",
  axe_principal_id: axeId ? String(axeId) : "",
  axes_secondaires: [],
});

export function MembresSection({ centre, editable, onSaved }: SectionProps) {
  const [editing, setEditing] = useState<MembreEdition | "new" | null>(null);
  const [form, setForm] = useState<MembreForm>(vide());
  const [cv, setCv] = useState<File | null>(null);
  const [supprimerCv, setSupprimerCv] = useState(false);
  const [photo, setPhoto] = useState<ChoixPhoto>(AUCUNE_PHOTO);
  const [busy, setBusy] = useState(false);
  const { errors, handle, clear } = useFieldErrors();

  const ouvrir = (membre: MembreEdition | "new", axeId?: number) => {
    clear();
    setCv(null);
    setSupprimerCv(false);
    setPhoto(AUCUNE_PHOTO);
    setEditing(membre);
    setForm(
      membre === "new"
        ? vide(axeId)
        : {
            nom: membre.nom,
            prenom: membre.prenom,
            grade: membre.grade ?? "",
            etablissement: membre.etablissement,
            laboratoire: membre.laboratoire ?? "",
            statut: membre.statut,
            email: membre.email ?? "",
            open_research_url: membre.open_research_url ?? "",
            axe_principal_id: membre.axe_principal_id ? String(membre.axe_principal_id) : "",
            axes_secondaires: membre.axes_secondaires,
          },
    );
  };

  const save = async (event: FormEvent) => {
    event.preventDefault();
    if (!editing) return;
    clear();
    setBusy(true);
    const data = new FormData();
    for (const [k, v] of Object.entries(form)) {
      if (k === "axes_secondaires") continue;
      data.append(k, String(v));
    }
    form.axes_secondaires
      .filter((id) => String(id) !== form.axe_principal_id)
      .forEach((id) => data.append("axes_secondaires[]", String(id)));
    if (cv) data.append("cv", cv);
    if (supprimerCv) data.append("supprimer_cv", "1");
    ajouterPhoto(data, photo);
    try {
      const res =
        editing === "new"
          ? await espaceApi.creerMembre(centre.id, data)
          : await espaceApi.modifierMembre(editing.id, data);
      setEditing(null);
      onSaved(res.data, res.message);
    } catch (error) {
      handle(error);
    } finally {
      setBusy(false);
    }
  };

  const supprimer = async (m: MembreEdition) => {
    try {
      const res = await espaceApi.supprimerMembre(m.id);
      onSaved(res.data, res.message);
    } catch (error) {
      notifyError(error);
    }
  };

  const permanents = centre.membres.filter((m) => m.statut === "permanent").length;
  const resumeEffectif =
    centre.membres.length === 0
      ? ""
      : `${compte(centre.membres.length, "chercheur")}${
          permanents > 0 && permanents < centre.membres.length
            ? `, dont ${compte(permanents, "membre permanent", "membres permanents")}`
            : ""
        }. `;

  const groupes = [
    ...centre.axes.map((axe) => ({
      id: axe.id as number | null,
      titre: axe.intitule,
      membres: centre.membres.filter((m) => m.axe_principal_id === axe.id),
    })),
    { id: null, titre: "Sans axe principal", membres: centre.membres.filter((m) => !m.axe_principal_id) },
  ].filter((g) => g.id !== null || g.membres.length > 0);

  return (
    <SectionCard
      title="4. Chercheurs"
      description={`${resumeEffectif}L’adresse e-mail et le CV ne sont pas publiés sur le site.`}
      actions={
        editable ? (
          <Button onClick={() => ouvrir("new")}>
            <Plus /> Ajouter un chercheur
          </Button>
        ) : null
      }
    >
      <Consigne>
        <p className="font-medium text-[var(--ink)]">Pour chaque chercheur, indiquez :</p>
        <p>
          nom et prénom, établissement et laboratoire de rattachement, axe de recherche, statut (membre permanent ou
          associé), CV (PDF) ou lien Open Research, adresse e-mail institutionnelle.
        </p>
      </Consigne>

      {centre.axes.length === 0 ? (
        <p className="mt-4 text-sm text-amber-800">Créez d’abord les axes de recherche (section 3) pour y rattacher les chercheurs.</p>
      ) : null}

      <div className="mt-5 space-y-6">
        {groupes.map((g) => (
          <div key={g.id ?? "aucun"}>
            <div className="mb-2 flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-[var(--ink)]">
                {g.titre} <span className="font-normal text-muted-foreground">({g.membres.length})</span>
              </h3>
              {editable && g.id ? (
                <Button size="sm" variant="ghost" onClick={() => ouvrir("new", g.id ?? undefined)}>
                  <Plus /> Ajouter dans cet axe
                </Button>
              ) : null}
            </div>
            {g.membres.length === 0 ? (
              <EmptyState>Aucun chercheur dans cet axe.</EmptyState>
            ) : (
              <div className="overflow-x-auto rounded-lg border border-[var(--line)] bg-white">
                <table className="w-full text-sm">
                  <thead className="bg-[var(--paper)] text-left text-xs uppercase tracking-wide text-muted-foreground">
                    <tr>
                      <th className="px-3 py-2">Nom</th>
                      <th className="px-3 py-2">Établissement / laboratoire</th>
                      <th className="px-3 py-2">Statut</th>
                      <th className="px-3 py-2">E-mail</th>
                      <th className="px-3 py-2">CV</th>
                      {editable ? <th className="px-3 py-2" /> : null}
                    </tr>
                  </thead>
                  <tbody>
                    {g.membres.map((m) => (
                      <tr key={m.id} className="border-t border-[var(--soft-line)]">
                        <td className="px-3 py-2 font-medium">
                          {nomComplet(m)}
                          {m.grade ? <span className="block text-xs font-normal text-muted-foreground">{m.grade}</span> : null}
                        </td>
                        <td className="px-3 py-2">
                          {m.etablissement}
                          {m.laboratoire ? <span className="block text-xs text-muted-foreground">{m.laboratoire}</span> : null}
                        </td>
                        <td className="px-3 py-2">{m.statut === "permanent" ? "Membre permanent" : "Membre associé"}</td>
                        <td className="px-3 py-2 text-xs">{m.email || "—"}</td>
                        <td className="px-3 py-2">
                          <div className="flex gap-2">
                            {m.cv_url ? (
                              <a href={m.cv_url} target="_blank" rel="noreferrer" aria-label={`CV de ${nomComplet(m)} (nouvel onglet)`} className="text-[var(--deep-clay)]">
                                <FileText className="size-4" />
                              </a>
                            ) : null}
                            {m.open_research_url ? (
                              <a href={m.open_research_url} target="_blank" rel="noreferrer" aria-label={`Profil Open Research de ${nomComplet(m)} (nouvel onglet)`} className="text-[var(--deep-clay)]">
                                <ExternalLink className="size-4" />
                              </a>
                            ) : null}
                            {!m.cv_url && !m.open_research_url ? "—" : null}
                          </div>
                        </td>
                        {editable ? (
                          <td className="px-3 py-2 text-right whitespace-nowrap">
                            <Button variant="ghost" size="icon-sm" aria-label={`Modifier ${nomComplet(m)}`} onClick={() => ouvrir(m)}>
                              <Pencil />
                            </Button>
                            <ConfirmAction
                              title={`Supprimer ${nomComplet(m)} ?`}
                              confirmLabel="Supprimer"
                              destructive
                              onConfirm={() => supprimer(m)}
                              trigger={
                                <Button variant="ghost" size="icon-sm" aria-label={`Supprimer ${nomComplet(m)}`} className="text-red-700">
                                  <Trash2 />
                                </Button>
                              }
                            />
                          </td>
                        ) : null}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ))}
      </div>

      <FormDialog
        open={editing !== null}
        onOpenChange={(o) => !o && setEditing(null)}
        title={editing === "new" ? "Ajouter un chercheur" : "Modifier le chercheur"}
        wide
      >
        <form className="grid gap-4 sm:grid-cols-2" onSubmit={save}>
          <Field label="Nom" required error={errors.nom}>
            <input className={inputClass} required value={form.nom} onChange={(e) => setForm({ ...form, nom: e.target.value })} />
          </Field>
          <Field label="Prénom" required error={errors.prenom}>
            <input className={inputClass} required value={form.prenom} onChange={(e) => setForm({ ...form, prenom: e.target.value })} />
          </Field>
          <Field label="Grade" error={errors.grade}>
            <ChoixAvecAutre
              label="Grade"
              value={form.grade}
              onChange={(grade) => setForm((f) => ({ ...f, grade }))}
              groupes={GRADES}
              recherche={false}
              placeholder="Choisir le grade"
              autreLabel="Autre grade (à préciser)"
              autrePlaceholder="Ex. : Professeur visiteur, ingénieur de recherche…"
              maxLength={120}
              invalid={Boolean(errors.grade)}
            />
          </Field>
          <Field label="Statut dans le centre" required error={errors.statut}>
            <select className={inputClass} value={form.statut} onChange={(e) => setForm({ ...form, statut: e.target.value as MembreForm["statut"] })}>
              <option value="permanent">Membre permanent</option>
              <option value="associe">Membre associé</option>
            </select>
          </Field>
          <Field
            label="Établissement de rattachement"
            required
            error={errors.etablissement}
            className="sm:col-span-2"
            hint="Les établissements de l’Université Cadi Ayyad. Pour une autre université, choisissez « Autre »."
          >
            <ChoixAvecAutre
              label="Établissement de rattachement"
              value={form.etablissement}
              onChange={(etablissement) => setForm((f) => ({ ...f, etablissement }))}
              groupes={ETABLISSEMENTS}
              required
              placeholder="Choisir l’établissement"
              rechercheLabel="Rechercher : nom, sigle (FSSM, ENSA…) ou ville"
              autreLabel="Autre université ou établissement"
              autrePlaceholder="Ex. : Université Mohammed V, Faculté des Sciences de Rabat"
              invalid={Boolean(errors.etablissement)}
            />
          </Field>
          <Field
            label="Laboratoire de rattachement"
            error={errors.laboratoire}
            className="sm:col-span-2"
            hint="Laboratoires et équipes accrédités à l’UCA. Pour un autre laboratoire, choisissez « Autre »."
          >
            <ChoixAvecAutre
              label="Laboratoire de rattachement"
              value={form.laboratoire}
              onChange={(laboratoire) => setForm((f) => ({ ...f, laboratoire }))}
              groupes={LABORATOIRES}
              placeholder="Choisir le laboratoire"
              rechercheLabel="Rechercher un laboratoire ou une équipe"
              autreLabel="Autre laboratoire"
              autrePlaceholder="Nom du laboratoire et de l’établissement"
              invalid={Boolean(errors.laboratoire)}
            />
          </Field>
          <Field label="Adresse e-mail institutionnelle" required error={errors.email}>
            <input className={inputClass} type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </Field>
          <Field label="Lien Open Research" error={errors.open_research_url}>
            <input className={inputClass} type="url" placeholder="https://" value={form.open_research_url} onChange={(e) => setForm({ ...form, open_research_url: e.target.value })} />
          </Field>
          <Field label="Axe principal" error={errors.axe_principal_id}>
            <select className={inputClass} value={form.axe_principal_id} onChange={(e) => setForm({ ...form, axe_principal_id: e.target.value })}>
              <option value="">Aucun axe principal</option>
              {centre.axes.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.intitule}
                </option>
              ))}
            </select>
          </Field>
          <PhotoPersonneField
            className="sm:col-span-2"
            actuelle={editing !== "new" ? editing?.photo_url : null}
            prenom={form.prenom}
            nom={form.nom}
            choix={photo}
            onChange={setPhoto}
            error={errors.photo}
          />
          <Field label="CV" hint="PDF · 5 Mo maximum." error={errors.cv}>
            <input className={inputClass} type="file" accept="application/pdf" onChange={(e) => setCv(e.target.files?.[0] ?? null)} />
          </Field>
          {editing !== "new" && editing?.cv_url && !supprimerCv && !cv ? (
            <p className="text-xs text-muted-foreground sm:col-span-2">
              Un CV est déjà enregistré.{" "}
              <button type="button" className="text-red-700 hover:underline" onClick={() => setSupprimerCv(true)}>
                Le retirer
              </button>
            </p>
          ) : null}
          {centre.axes.length > 1 ? (
            <fieldset className="space-y-2 sm:col-span-2">
              <legend className="text-sm font-medium">Autres axes auxquels le chercheur participe</legend>
              <div className="flex flex-wrap gap-3">
                {centre.axes
                  .filter((a) => String(a.id) !== form.axe_principal_id)
                  .map((a) => (
                    <label key={a.id} className="flex items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        checked={form.axes_secondaires.includes(a.id)}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            axes_secondaires: e.target.checked
                              ? [...form.axes_secondaires, a.id]
                              : form.axes_secondaires.filter((x) => x !== a.id),
                          })
                        }
                      />
                      {a.intitule}
                    </label>
                  ))}
              </div>
            </fieldset>
          ) : null}
          <div className="flex justify-end gap-2 pt-2 sm:col-span-2">
            <Button type="button" variant="outline" onClick={() => setEditing(null)}>
              Annuler
            </Button>
            <Button type="submit" disabled={busy}>
              {busy ? "Enregistrement…" : "Enregistrer"}
            </Button>
          </div>
        </form>
      </FormDialog>
    </SectionCard>
  );
}
