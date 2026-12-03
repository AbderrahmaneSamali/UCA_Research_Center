import { Button } from "@/components/ui/button";
import { espaceApi } from "@/lib/centres-api";
import { Field, inputClass, SectionCard } from "../form";
import { SaveStatus, useSectionDraft } from "./useSectionDraft";
import type { SectionProps } from "./types";

const BLOCS = [
  { key: "domaines_expertise", label: "Domaines d’expertise" },
  { key: "competences_scientifiques", label: "Compétences scientifiques" },
  { key: "savoir_faire", label: "Savoir-faire" },
  { key: "services_prestations", label: "Services et prestations" },
] as const;

export function CompetencesSection(props: SectionProps) {
  const { centre, editable } = props;
  const draft = useSectionDraft(props, "competences", (centre) => Object.fromEntries(
    BLOCS.map((b) => [b.key, centre.competences[b.key] ?? ""]),
  ), (form, revision) => espaceApi.competences(centre.id, form, revision));
  const { value: form, update: setForm, busy } = draft;
  const errors = draft.failure?.fields ?? {};

  return (
    <SectionCard
      title="6. Compétences et expertises"
      description="Une compétence par ligne : chaque ligne devient un élément de liste sur la page publique."
    >
      <form className="space-y-5" onSubmit={(event) => { event.preventDefault(); void draft.flush(); }}>
        <div className="grid gap-5 md:grid-cols-2">
          {BLOCS.map((b) => (
            <Field key={b.key} label={b.label} error={errors[b.key]}>
              <textarea
                id={b.key}
                maxLength={6000}
                aria-invalid={Boolean(errors[b.key])}
                className={`${inputClass} min-h-36`}
                disabled={!editable}
                value={form[b.key]}
                onChange={(e) => setForm({ ...form, [b.key]: e.target.value })}
              />
            </Field>
          ))}
        </div>
        {editable ? (
          <><SaveStatus save={draft} /><Button type="submit" disabled={busy}>Enregistrer</Button></>
        ) : null}
      </form>
    </SectionCard>
  );
}
