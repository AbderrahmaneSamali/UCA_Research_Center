import { Button } from "@/components/ui/button";
import { espaceApi } from "@/lib/centres-api";
import { Consigne, FieldError, FormattingHint, longTextClass, SectionCard, WordCounter } from "../form";
import { DraftFooter, useSectionDraft } from "./useSectionDraft";
import type { SectionProps } from "./types";

export function ProjetSection(props: SectionProps) {
  const { centre, editable } = props;
  const draft = useSectionDraft(props, "projet", (centre) => centre.projet_federateur ?? "",
    (texte, revision) => espaceApi.projetFederateur(centre.id, texte, revision));
  const { value: texte, update: setTexte, busy } = draft;
  const error = draft.failure?.fields.projet_federateur;

  return (
    <SectionCard title="2. Projet fédérateur" description="Longueur maximale : 6 lignes (environ 100 à 120 mots).">
      <form className="space-y-3" onSubmit={(event) => { event.preventDefault(); void draft.flush(); }}>
        <Consigne>
          <p className="font-medium text-[var(--ink)]">Présenter, en quelques lignes :</p>
          <ul className="list-disc space-y-0.5 pl-5">
            <li>le projet scientifique fédérateur qui constitue le fil conducteur du Centre</li>
            <li>comment il fédère les compétences autour d’une ambition commune</li>
          </ul>
        </Consigne>
        {editable ? <FormattingHint /> : null}
        <textarea
          id="projet_federateur"
          maxLength={4000}
          aria-invalid={Boolean(error)}
          className={longTextClass}
          aria-label="Projet scientifique fédérateur"
          disabled={!editable}
          value={texte}
          onChange={(e) => setTexte(e.target.value)}
        />
        <WordCounter text={texte} max={120} />
        {error ? <FieldError>{error}</FieldError> : null}
        {editable ? (
          <DraftFooter save={draft}><Button type="submit" disabled={busy}>Enregistrer</Button></DraftFooter>
        ) : null}
      </form>
    </SectionCard>
  );
}
