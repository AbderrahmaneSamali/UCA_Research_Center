import { useState, type FormEvent } from "react";
import { FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { espaceApi } from "@/lib/centres-api";
import { Field, FormattingHint, inputClass, longTextClass, SectionCard } from "../form";
import { DraftFooter, useSectionDraft } from "./useSectionDraft";
import type { SectionProps } from "./types";

function rapportForm({ titre, description }: { titre: string; description: string }) {
  const form = new FormData();
  form.append("rapport_titre", titre);
  form.append("rapport_description", description);
  return form;
}

export function RapportSection(props: SectionProps) {
  const { centre, editable } = props;
  const [file, setFile] = useState<File | null>(null);
  const [supprimer, setSupprimer] = useState(false);
  const draft = useSectionDraft(props, "rapport", (centre) => ({
    titre: centre.rapport.titre ?? "", description: centre.rapport.description ?? "",
  }), (value, revision) => espaceApi.rapport(centre.id, rapportForm(value), revision), Boolean(file || supprimer));
  const { titre, description } = draft.value;
  const errors = draft.failure?.fields ?? {};

  const save = async (event: FormEvent) => {
    event.preventDefault();
    if (!file && !supprimer) {
      await draft.flush();
      return;
    }
    const ok = await draft.saveAttachment((value, revision) => {
      const form = rapportForm(value);
      if (file) form.append("fichier", file);
      if (supprimer) form.append("supprimer_fichier", "1");
      return espaceApi.rapport(centre.id, form, revision);
    });
    if (ok) {
      setFile(null);
      setSupprimer(false);
    }
  };

  return (
    <SectionCard
      title="9. Production scientifique"
      description="Section facultative. Le rapport d’activité du centre et sa description, affichés dans la rubrique « Production scientifique » de la fiche publique."
    >
      <form className="space-y-4" onSubmit={save}>
        <Field label="Titre du rapport" error={errors.rapport_titre}>
          <input
            className={inputClass}
            disabled={!editable}
            value={titre}
            placeholder="Ex. : Rapport d’activité 2025–2026"
            maxLength={255}
            onChange={(e) => draft.update({ ...draft.value, titre: e.target.value })}
          />
        </Field>
        <Field label="Description" error={errors.rapport_description} hint={editable ? <FormattingHint inline /> : undefined}>
          <textarea
            className={longTextClass}
            disabled={!editable}
            value={description}
            placeholder="Présentez brièvement le contenu du rapport…"
            maxLength={4000}
            onChange={(e) => draft.update({ ...draft.value, description: e.target.value })}
          />
        </Field>
        {centre.rapport.fichier_url && !supprimer ? (
          <div className="flex flex-wrap items-center gap-3 rounded-md border border-[var(--line)] bg-white p-3 text-sm">
            <FileText className="size-4 text-[var(--deep-clay)]" />
            <a href={centre.rapport.fichier_url} target="_blank" rel="noreferrer" className="underline-offset-4 hover:underline">
              Rapport actuel (PDF)
            </a>
            {editable ? (
              <button type="button" disabled={draft.busy} className="ml-auto text-xs text-red-700 hover:underline" onClick={() => setSupprimer(true)}>
                Retirer le fichier
              </button>
            ) : null}
          </div>
        ) : null}
        {editable ? (
          <Field label="Joindre le rapport" hint="PDF · 10 Mo maximum." error={errors.fichier}>
            <input
              className={inputClass}
              type="file"
              key={file?.name ?? "empty"}
              disabled={draft.busy}
              accept="application/pdf"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            />
            {file && <span className="block text-sm">{file.name}</span>}
          </Field>
        ) : null}
        {editable ? (
          <DraftFooter save={draft} attachmentPending={Boolean(file || supprimer)}>
            {(file || supprimer) && <Button type="button" variant="outline" disabled={draft.busy} onClick={() => { setFile(null); setSupprimer(false); }}>Annuler la modification du fichier</Button>}
            <Button type="submit" disabled={draft.busy}>Enregistrer</Button>
          </DraftFooter>
        ) : null}
      </form>
    </SectionCard>
  );
}
