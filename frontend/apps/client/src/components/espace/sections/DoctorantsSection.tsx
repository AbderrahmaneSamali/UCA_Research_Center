import { useState, type FormEvent } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { espaceApi, formatDate, nomComplet, type DoctorantEdition } from "@/lib/centres-api";
import { ConfirmAction, FormDialog } from "../dialogs";
import { accord, compte } from "@/components/research/format";
import { Consigne, EmptyState, Field, inputClass, notifyError, SectionCard, useFieldErrors } from "../form";
import type { SectionProps } from "./types";

type DocForm = Omit<DoctorantEdition, "id" | "date_premiere_inscription" | "co_directeur_these" | "laboratoire"> & {
  date_premiere_inscription: string;
  co_directeur_these: string;
  laboratoire: string;
};

const vide: DocForm = {
  nom: "",
  prenom: "",
  sujet_these: "",
  date_premiere_inscription: "",
  directeur_these: "",
  co_directeur_these: "",
  etablissement_inscription: "Université Cadi Ayyad",
  laboratoire: "",
};

export function DoctorantsSection({ centre, editable, onSaved }: SectionProps) {
  const [editing, setEditing] = useState<DoctorantEdition | "new" | null>(null);
  const [form, setForm] = useState<DocForm>(vide);
  const [busy, setBusy] = useState(false);
  const { errors, handle, clear } = useFieldErrors();

  const ouvrir = (d: DoctorantEdition | "new") => {
    clear();
    setEditing(d);
    setForm(
      d === "new"
        ? vide
        : {
            nom: d.nom,
            prenom: d.prenom,
            sujet_these: d.sujet_these,
            date_premiere_inscription: d.date_premiere_inscription ?? "",
            directeur_these: d.directeur_these,
            co_directeur_these: d.co_directeur_these ?? "",
            etablissement_inscription: d.etablissement_inscription,
            laboratoire: d.laboratoire ?? "",
          },
    );
  };

  const save = async (event: FormEvent) => {
    event.preventDefault();
    if (!editing) return;
    clear();
    setBusy(true);
    try {
      const res =
        editing === "new"
          ? await espaceApi.creerDoctorant(centre.id, form)
          : await espaceApi.modifierDoctorant(editing.id, form);
      setEditing(null);
      onSaved(res.data, res.message);
    } catch (error) {
      handle(error);
    } finally {
      setBusy(false);
    }
  };

  const supprimer = async (d: DoctorantEdition) => {
    try {
      const res = await espaceApi.supprimerDoctorant(d.id);
      onSaved(res.data, res.message);
    } catch (error) {
      notifyError(error);
    }
  };

  const set = (k: keyof DocForm) => (e: { target: { value: string } }) => setForm({ ...form, [k]: e.target.value });

  return (
    <SectionCard
      title="5. Doctorants"
      description={`${compte(centre.doctorants.length, "doctorant")} ${accord(centre.doctorants.length, "enregistré")}.`}
      actions={
        editable ? (
          <Button id="ajouter-doctorant" onClick={() => ouvrir("new")}>
            <Plus /> Ajouter un doctorant
          </Button>
        ) : null
      }
    >
      <Consigne>
        Pour chaque doctorant, indiquez : nom et prénom, sujet de thèse, date de première inscription, direction et
        codirection de thèse, établissement d’inscription, laboratoire de rattachement.
      </Consigne>
      <div className="mt-4">
        {centre.doctorants.length === 0 ? (
          <EmptyState>Aucun doctorant. Cliquez sur « Ajouter un doctorant » pour commencer.</EmptyState>
        ) : (
          <ul className="grid gap-3 md:grid-cols-2">
            {centre.doctorants.map((d) => (
              <li key={d.id} className="rounded-lg border border-[var(--line)] bg-white p-4 text-sm">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-semibold text-[var(--ink)]">{nomComplet(d)}</h3>
                  {editable ? (
                    <div className="flex">
                      <Button variant="ghost" size="icon-sm" aria-label={`Modifier ${nomComplet(d)}`} onClick={() => ouvrir(d)}>
                        <Pencil />
                      </Button>
                      <ConfirmAction
                        title={`Supprimer ${nomComplet(d)} ?`}
                        confirmLabel="Supprimer"
                        destructive
                        onConfirm={() => supprimer(d)}
                        trigger={
                          <Button variant="ghost" size="icon-sm" aria-label={`Supprimer ${nomComplet(d)}`} className="text-red-700">
                            <Trash2 />
                          </Button>
                        }
                      />
                    </div>
                  ) : null}
                </div>
                <p className="mt-1 text-muted-foreground">{d.sujet_these}</p>
                <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-1 text-xs">
                  <dt className="text-muted-foreground">1ʳᵉ inscription</dt>
                  <dd>{formatDate(d.date_premiere_inscription)}</dd>
                  <dt className="text-muted-foreground">Direction</dt>
                  <dd>{d.directeur_these}</dd>
                  <dt className="text-muted-foreground">Codirection</dt>
                  <dd>{d.co_directeur_these || "—"}</dd>
                  <dt className="text-muted-foreground">Établissement</dt>
                  <dd>{d.etablissement_inscription}</dd>
                  <dt className="text-muted-foreground">Laboratoire</dt>
                  <dd>{d.laboratoire || "—"}</dd>
                </dl>
              </li>
            ))}
          </ul>
        )}
      </div>

      <FormDialog
        open={editing !== null}
        onOpenChange={(o) => !o && setEditing(null)}
        title={editing === "new" ? "Ajouter un doctorant" : "Modifier le doctorant"}
        wide
      >
        <form className="grid gap-4 sm:grid-cols-2" onSubmit={save}>
          <Field label="Nom" required error={errors.nom}>
            <input className={inputClass} required value={form.nom} onChange={set("nom")} />
          </Field>
          <Field label="Prénom" required error={errors.prenom}>
            <input className={inputClass} required value={form.prenom} onChange={set("prenom")} />
          </Field>
          <Field label="Sujet de thèse" required error={errors.sujet_these} className="sm:col-span-2">
            <textarea className={`${inputClass} min-h-20`} required value={form.sujet_these} onChange={set("sujet_these")} />
          </Field>
          <Field label="Date de première inscription" required error={errors.date_premiere_inscription}>
            <input className={inputClass} type="date" required value={form.date_premiere_inscription} onChange={set("date_premiere_inscription")} />
          </Field>
          <Field label="Établissement d’inscription" required error={errors.etablissement_inscription}>
            <input className={inputClass} required value={form.etablissement_inscription} onChange={set("etablissement_inscription")} />
          </Field>
          <Field label="Direction de thèse" required error={errors.directeur_these}>
            <input className={inputClass} required value={form.directeur_these} onChange={set("directeur_these")} />
          </Field>
          <Field label="Codirection de thèse (facultatif)" error={errors.co_directeur_these}>
            <input className={inputClass} value={form.co_directeur_these} onChange={set("co_directeur_these")} />
          </Field>
          <Field label="Laboratoire de rattachement" error={errors.laboratoire} className="sm:col-span-2">
            <input className={inputClass} value={form.laboratoire} onChange={set("laboratoire")} />
          </Field>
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
