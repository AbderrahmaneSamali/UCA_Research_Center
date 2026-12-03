import { Button } from "@/components/ui/button";
import { espaceApi } from "@/lib/centres-api";
import { Field, longTextClass, SectionCard } from "../form";
import { DraftFooter, useSectionDraft } from "./useSectionDraft";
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
      title="6. Compétences"
      description="Une compétence par ligne : chaque ligne devient un élément de liste sur la fiche publique. Renseignez au moins une des quatre rubriques."
    >
      <form onSubmit={(event) => { event.preventDefault(); void draft.flush(); }}>
        <div className="grid gap-5 md:grid-cols-2">
          {BLOCS.map((b) => (
            <Field key={b.key} label={b.label} error={errors[b.key]}>
              <textarea
                id={b.key}
                maxLength={6000}
                aria-invalid={Boolean(errors[b.key])}
                className={longTextClass}
                disabled={!editable}
                value={form[b.key]}
                onChange={(e) => setForm({ ...form, [b.key]: e.target.value })}
              />
            </Field>
          ))}
        </div>
        {editable ? (
          <DraftFooter save={draft}><Button type="submit" disabled={busy}>Enregistrer</Button></DraftFooter>
        ) : null}
      </form>
    </SectionCard>
  );
}
