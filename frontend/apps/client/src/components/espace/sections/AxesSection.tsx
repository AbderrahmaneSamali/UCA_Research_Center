import { useState, type FormEvent } from "react";
import { Pencil, Plus, Trash2, UserPlus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { espaceApi, nomComplet, type AxeEdition, type Coordinateur } from "@/lib/centres-api";
import { ConfirmAction, FormDialog } from "../dialogs";
import { ChoixAvecAutre } from "../ChoixAvecAutre";
import { ETABLISSEMENTS, GRADES } from "@/lib/uca-referentiel";
import { Consigne, EmptyState, Field, inputClass, notifyError, SectionCard, useFieldErrors } from "../form";
import type { SectionProps } from "./types";

type AxeForm = {
  intitule: string;
  objectifs: string;
  problematiques: string;
  coordinateurs: Coordinateur[];
};

const vide: AxeForm = { intitule: "", objectifs: "", problematiques: "", coordinateurs: [] };
const coordVide: Coordinateur = { nom: "", prenom: "", grade: "", etablissement: "", expertise: "" };

export function AxesSection({ centre, editable, onSaved }: SectionProps) {
  const [editing, setEditing] = useState<AxeEdition | "new" | null>(null);
  const [form, setForm] = useState<AxeForm>(vide);
  const [busy, setBusy] = useState(false);
  const { errors, handle, clear } = useFieldErrors();

  const ouvrir = (axe: AxeEdition | "new") => {
    clear();
    setEditing(axe);
    setForm(
      axe === "new"
        ? { ...vide, coordinateurs: [{ ...coordVide }] }
        : {
            intitule: axe.intitule,
            objectifs: axe.objectifs ?? "",
            problematiques: axe.problematiques ?? "",
            coordinateurs: axe.coordinateurs.map((c) => ({ ...c })),
          },
    );
  };

  const majCoord = (i: number, champ: keyof Coordinateur, valeur: string) =>
    setForm((f) => ({
      ...f,
      coordinateurs: f.coordinateurs.map((c, j) => (j === i ? { ...c, [champ]: valeur } : c)),
    }));

  const save = async (event: FormEvent) => {
    event.preventDefault();
    if (!editing) return;
    clear();
    setBusy(true);
    const payload = {
      ...form,
      coordinateurs: form.coordinateurs.filter((c) => c.nom.trim() || c.prenom.trim()),
    };
    try {
      const res =
        editing === "new"
          ? await espaceApi.creerAxe(centre.id, payload)
          : await espaceApi.modifierAxe(editing.id, payload);
      setEditing(null);
      onSaved(res.data, res.message);
    } catch (error) {
      handle(error);
    } finally {
      setBusy(false);
    }
  };

  const supprimer = async (axe: AxeEdition) => {
    try {
      const res = await espaceApi.supprimerAxe(axe.id);
      onSaved(res.data, res.message);
    } catch (error) {
      notifyError(error);
    }
  };

  return (
    <SectionCard
      title="3. Axes de recherche"
      description="Pour chaque axe : ses objectifs, ses problématiques et sa coordination. Les personnes qui coordonnent les axes forment la rubrique « Gouvernance » de la fiche publique."
      actions={
        editable ? (
          <Button id="ajouter-axe" onClick={() => ouvrir("new")}>
            <Plus /> Ajouter un axe
          </Button>
        ) : null
      }
    >
      {centre.axes.length === 0 ? (
        <EmptyState>Aucun axe de recherche. Cliquez sur « Ajouter un axe » pour commencer.</EmptyState>
      ) : (
        <ol className="space-y-4">
          {centre.axes.map((axe, index) => (
            <li key={axe.id} className="rounded-lg border border-[var(--line)] bg-white p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <span className="text-xs font-semibold uppercase tracking-wide text-[var(--clay)]">Axe {index + 1}</span>
                  <h3 className="font-heading text-base font-medium text-[var(--ink)]">{axe.intitule}</h3>
                </div>
                {editable ? (
                  <div className="flex gap-1">
                    <Button variant="ghost" size="sm" onClick={() => ouvrir(axe)}>
                      <Pencil /> Modifier
                    </Button>
                    <ConfirmAction
                      title="Supprimer cet axe ?"
                      description="La coordination de l’axe sera supprimée. Les chercheurs rattachés à cet axe restent dans la liste, sans axe principal."
                      confirmLabel="Supprimer"
                      destructive
                      onConfirm={() => supprimer(axe)}
                      trigger={
                        <Button variant="ghost" size="sm" className="text-red-700">
                          <Trash2 /> Supprimer
                        </Button>
                      }
                    />
                  </div>
                ) : null}
              </div>
              <div className="mt-3 grid gap-3 text-sm md:grid-cols-2">
                <div>
                  <p className="font-medium text-[var(--ink)]">Objectifs</p>
                  <p className="mt-1 whitespace-pre-wrap text-muted-foreground">{axe.objectifs || "—"}</p>
                </div>
                <div>
                  <p className="font-medium text-[var(--ink)]">Problématiques</p>
                  <p className="mt-1 whitespace-pre-wrap text-muted-foreground">{axe.problematiques || "—"}</p>
                </div>
              </div>
              <div className="mt-3 text-sm">
                <p className="font-medium text-[var(--ink)]">Coordination</p>
                {axe.coordinateurs.length === 0 ? (
                  <p className="text-muted-foreground">—</p>
                ) : (
                  <ul className="mt-1 space-y-0.5 text-muted-foreground">
                    {axe.coordinateurs.map((c) => (
                      <li key={c.id}>
                        <span className="text-foreground">{nomComplet(c)}</span>
                        {[c.grade, c.etablissement, c.expertise].filter(Boolean).length > 0
                          ? ` — ${[c.grade, c.etablissement, c.expertise].filter(Boolean).join(" · ")}`
                          : ""}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </li>
          ))}
        </ol>
      )}

      <FormDialog
        open={editing !== null}
        onOpenChange={(o) => !o && setEditing(null)}
        title={editing === "new" ? "Ajouter un axe" : "Modifier l’axe"}
        wide
      >
        <form className="space-y-4" onSubmit={save}>
          <Field label="Intitulé de l’axe" required error={errors.intitule}>
            <input className={inputClass} required value={form.intitule} onChange={(e) => setForm({ ...form, intitule: e.target.value })} />
          </Field>
          <Field label="Objectifs scientifiques" hint="Un objectif par ligne." error={errors.objectifs}>
            <textarea className={`${inputClass} min-h-28`} value={form.objectifs} onChange={(e) => setForm({ ...form, objectifs: e.target.value })} />
          </Field>
          <Field label="Problématiques traitées" hint="Une problématique par ligne." error={errors.problematiques}>
            <textarea className={`${inputClass} min-h-28`} value={form.problematiques} onChange={(e) => setForm({ ...form, problematiques: e.target.value })} />
          </Field>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium">Coordination de l’axe</p>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setForm({ ...form, coordinateurs: [...form.coordinateurs, { ...coordVide }] })}
              >
                <UserPlus /> Ajouter une personne
              </Button>
            </div>
            <Consigne>Pour chaque personne : nom, prénom, grade, établissement et domaine d’expertise.</Consigne>
            {form.coordinateurs.map((c, i) => (
              <div key={i} className="relative grid gap-2 rounded-md border border-[var(--line)] bg-[var(--paper)] p-3 sm:grid-cols-2">
                <button
                  type="button"
                  aria-label="Retirer cette personne"
                  className="absolute right-2 top-2 text-muted-foreground hover:text-red-700"
                  onClick={() => setForm({ ...form, coordinateurs: form.coordinateurs.filter((_, j) => j !== i) })}
                >
                  <X className="size-4" />
                </button>
                <input className={inputClass} placeholder="Nom *" value={c.nom} onChange={(e) => majCoord(i, "nom", e.target.value)} />
                <input className={inputClass} placeholder="Prénom *" value={c.prenom} onChange={(e) => majCoord(i, "prenom", e.target.value)} />
                <ChoixAvecAutre
                  label="Grade"
                  value={c.grade ?? ""}
                  onChange={(v) => majCoord(i, "grade", v)}
                  groupes={GRADES}
                  recherche={false}
                  placeholder="Grade"
                  autreLabel="Autre grade (à préciser)"
                  autrePlaceholder="Grade"
                  maxLength={120}
                />
                <ChoixAvecAutre
                  label="Établissement"
                  value={c.etablissement ?? ""}
                  onChange={(v) => majCoord(i, "etablissement", v)}
                  groupes={ETABLISSEMENTS}
                  placeholder="Établissement"
                  rechercheLabel="Rechercher : nom, sigle ou ville"
                  autreLabel="Autre université ou établissement"
                  autrePlaceholder="Nom de l’université ou de l’établissement"
                />
                <input className={`${inputClass} sm:col-span-2`} placeholder="Domaine d’expertise" value={c.expertise ?? ""} onChange={(e) => majCoord(i, "expertise", e.target.value)} />
                {errors[`coordinateurs.${i}.nom`] || errors[`coordinateurs.${i}.prenom`] ? (
                  <p className="text-xs text-red-700 sm:col-span-2">Le nom et le prénom sont obligatoires.</p>
                ) : null}
              </div>
            ))}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setEditing(null)}>
              Annuler
            </Button>
            <Button type="submit" disabled={busy}>
              {busy ? "Enregistrement…" : "Enregistrer l’axe"}
            </Button>
          </div>
        </form>
      </FormDialog>
    </SectionCard>
  );
}
