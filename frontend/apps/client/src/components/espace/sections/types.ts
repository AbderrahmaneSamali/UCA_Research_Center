import type { CentreEdition } from "@/lib/centres-api";

export type SectionProps = {
  centre: CentreEdition;
  /** false quand la fiche est soumise ou validée (lecture seule) */
  editable: boolean;
  onSaved: (centre: CentreEdition, message?: string) => void;
  draftPrefix: string;
  registerDraft: (beforeLeave: () => Promise<boolean>) => () => void;
};
