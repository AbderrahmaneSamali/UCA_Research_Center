import { useEffect, useLayoutEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { initialesDirecteur, nomDirecteur } from "@/components/research/format";
import { apiUrl } from "@/lib/api-base";
import { espaceApi, type CentreEdition } from "@/lib/centres-api";
import { ConfirmAction } from "../dialogs";
import { Field, FormFooter, inputClass, SectionCard } from "../form";

type Props = {
  centre: CentreEdition;
  editable: boolean;
  busy: boolean;
  error?: string;
  onPendingChange: (pending: boolean) => void;
  saveAttachment: (write: (revision: string) => Promise<{ data: CentreEdition }>) => Promise<boolean>;
};

/** The photo shown beside the director's name in the header of the public page. */
export function PortraitSection({ centre, editable, busy, error, onPendingChange, saveAttachment }: Props) {
  const portrait = centre.portrait_direction;
  const directeur = centre.direction?.[0];
  const nom = directeur ? nomDirecteur(directeur) : null;
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string>();
  const [selection, setSelection] = useState(0);
  const [status, setStatus] = useState("");
  const pending = Boolean(file);

  useLayoutEffect(() => {
    onPendingChange(pending);
    return () => onPendingChange(false);
  }, [pending, onPendingChange]);

  useEffect(() => {
    if (!file) {
      setPreview(undefined);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  function reset() {
    setFile(null);
    setSelection((previous) => previous + 1);
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    if (!file) return;
    setStatus("");
    const form = new FormData();
    form.append("portrait", file);
    if (await saveAttachment((revision) => espaceApi.portrait(centre.id, form, revision))) {
      reset();
      setStatus("Photo de la direction enregistrée.");
    }
  }

  async function remove() {
    setStatus("");
    if (await saveAttachment((revision) => espaceApi.supprimerPortrait(centre.id, revision))) {
      reset();
      setStatus("Photo de la direction retirée de la fiche.");
    }
  }

  const shown = preview ?? (portrait ? apiUrl(portrait.url) : undefined);

  return (
    <SectionCard
      title="Photo de la direction (facultative)"
      description={
        nom
          ? `La photo apparaît à côté du nom de ${nom}, dans l’encadré « Direction du centre » en tête de la fiche publique.`
          : "La photo apparaît dans l’encadré « Direction du centre » en tête de la fiche publique."
      }
    >
      <div className="mb-4 flex items-center gap-4">
        {shown ? (
          <img
            className="size-20 shrink-0 rounded-full border border-[var(--line)] object-cover"
            src={shown}
            alt={preview ? "Aperçu de la nouvelle photo" : "Photo enregistrée de la direction"}
          />
        ) : (
          <span
            aria-hidden="true"
            className="grid size-20 shrink-0 place-items-center rounded-full bg-[var(--deep-clay)] text-xl text-[#fffdfa]"
            style={{ fontFamily: "var(--heading-font)" }}
          >
            {directeur ? initialesDirecteur(directeur) : "?"}
          </span>
        )}
        <p className="text-sm text-muted-foreground">
          {shown
            ? preview
              ? "Aperçu : la photo est recadrée en cercle sur la fiche."
              : "Elle apparaît sur la fiche publique après validation, recadrée en cercle."
            : "Sans photo, les initiales s’affichent dans un cercle, comme ci-contre."}
        </p>
      </div>
      {editable && (
        <form className="space-y-4" onSubmit={save}>
          <Field
            label={portrait ? "Remplacer la photo" : "Ajouter une photo"}
            hint="JPEG ou PNG · 2 Mo maximum · 160 px minimum par côté. Une photo carrée, cadrée sur le visage, rend le mieux."
            error={error}
          >
            <input
              key={selection}
              type="file"
              accept="image/jpeg,image/png,.jpg,.jpeg,.png"
              className={inputClass}
              disabled={busy}
              onChange={(event) => {
                setFile(event.target.files?.[0] ?? null);
                setStatus("");
              }}
            />
          </Field>
          <FormFooter status={<span role="status">{status || (pending ? "Photo non enregistrée." : "")}</span>}>
            {portrait && (
              <ConfirmAction
                title="Retirer la photo de la direction ?"
                destructive
                confirmLabel="Retirer la photo"
                description="La photo de la version publiée reste en ligne jusqu’à la prochaine validation."
                trigger={
                  <Button type="button" variant="ghost" className="text-red-700 hover:text-red-800" disabled={busy}>
                    Retirer la photo
                  </Button>
                }
                onConfirm={remove}
              />
            )}
            {pending && (
              <Button type="button" variant="outline" disabled={busy} onClick={reset}>
                Annuler
              </Button>
            )}
            <Button type="submit" disabled={busy || !pending}>
              {busy && pending ? "Enregistrement…" : "Enregistrer la photo"}
            </Button>
          </FormFooter>
        </form>
      )}
    </SectionCard>
  );
}
