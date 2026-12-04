import { Button } from "@/components/ui/button";
import { espaceApi } from "@/lib/centres-api";
import { Consigne, FieldError, FormattingHint, SectionCard } from "../form";
import { RichTextEditor } from "../RichTextEditor";
import { DraftFooter, useSectionDraft } from "./useSectionDraft";
import type { SectionProps } from "./types";

export function ProjetSection(props: SectionProps) {
  const { centre, editable } = props;
  const draft = useSectionDraft(props, "projet", (centre) => centre.projet_federateur ?? "",
    (texte, revision) => espaceApi.projetFederateur(centre.id, texte, revision));
  const { value: texte, update: setTexte, busy } = draft;
  const error = draft.failure?.fields.projet_federateur;

  return (
    <SectionCard title="2. Projet fédérateur" description="Six lignes au maximum, soit 100 à 120 mots environ.">
      <form className="space-y-3" onSubmit={(event) => { event.preventDefault(); void draft.flush(); }}>
        <Consigne>
          <p className="font-medium text-[var(--ink)]">Présenter, en quelques lignes :</p>
          <ul className="list-disc space-y-0.5 pl-5">
            <li>le projet scientifique fédérateur qui constitue le fil conducteur du centre</li>
            <li>comment il fédère les compétences autour d’une ambition commune</li>
          </ul>
        </Consigne>
        {editable ? <FormattingHint /> : null}
        <RichTextEditor
          id="projet_federateur"
          maxLength={4000}
          maxWords={120}
          invalid={Boolean(error)}
          ariaLabel="Projet scientifique fédérateur"
          disabled={!editable}
          value={texte}
          placeholder="Le projet qui rassemble les équipes du centre…"
          onChange={setTexte}
        />
        {error ? <FieldError>{error}</FieldError> : null}
        {editable ? (
          <DraftFooter save={draft}><Button type="submit" disabled={busy}>Enregistrer</Button></DraftFooter>
        ) : null}
      </form>
    </SectionCard>
  );
}
