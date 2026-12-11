import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { initialesDirecteur } from "@/components/research/format";
import { Field, inputClass } from "./form";

/** The photo chosen in a person's form: a new file, removal of the current one, or nothing. */
export type ChoixPhoto = { file: File | null; supprimer: boolean };

export const AUCUNE_PHOTO: ChoixPhoto = { file: null, supprimer: false };

/** Adds the photo choice to a multipart form, as the API expects it. */
export function ajouterPhoto(data: FormData, choix: ChoixPhoto) {
  if (choix.file) data.append("photo", choix.file);
  else if (choix.supprimer) data.append("supprimer_photo", "1");
}

/**
 * Optional photo of a researcher or a doctoral student, in their form. Shows
 * the round crop the public page will use, with initials when there is none.
 */
export function PhotoPersonneField({
  actuelle,
  prenom,
  nom,
  choix,
  onChange,
  error,
  className,
}: {
  actuelle?: string | null;
  prenom: string;
  nom: string;
  choix: ChoixPhoto;
  onChange: (choix: ChoixPhoto) => void;
  error?: string;
  className?: string;
}) {
  const [apercu, setApercu] = useState<string>();

  useEffect(() => {
    if (!choix.file) {
      setApercu(undefined);
      return;
    }
    const url = URL.createObjectURL(choix.file);
    setApercu(url);
    return () => URL.revokeObjectURL(url);
  }, [choix.file]);

  // A stored file (/storage/…), used as is like the centre's cover image.
  const enregistree = actuelle && !choix.supprimer ? actuelle : undefined;
  const montree = apercu ?? enregistree;
  const initiales = initialesDirecteur({ prenom: prenom.trim() || null, nom: nom.trim() }) || "?";

  return (
    <Field
      label="Photo (facultative)"
      className={className}
      error={error}
      hint="JPEG ou PNG · 2 Mo maximum · 160 px minimum par côté. Ajoutez une photo uniquement avec l’accord de la personne. Elle paraît sur le site après validation de la fiche."
    >
      <div className="flex items-center gap-4">
        {montree ? (
          <img
            className="size-16 shrink-0 rounded-full border border-[var(--line)] object-cover"
            src={montree}
            alt={apercu ? "Aperçu de la nouvelle photo" : "Photo enregistrée"}
          />
        ) : (
          <span
            aria-hidden="true"
            className="grid size-16 shrink-0 place-items-center rounded-full bg-[var(--chip)] text-lg text-[var(--accent-ink)]"
            style={{ fontFamily: "var(--heading-font)" }}
          >
            {initiales}
          </span>
        )}
        <div className="min-w-0 flex-1 space-y-2">
          <input
            type="file"
            accept="image/jpeg,image/png,.jpg,.jpeg,.png"
            aria-label={montree ? "Remplacer la photo" : "Choisir une photo"}
            className={inputClass}
            onChange={(event) => onChange({ file: event.target.files?.[0] ?? null, supprimer: false })}
          />
          {actuelle && !choix.file ? (
            choix.supprimer ? (
              <p className="text-sm text-muted-foreground">
                La photo sera retirée à l’enregistrement.{" "}
                <button type="button" className="underline" onClick={() => onChange(AUCUNE_PHOTO)}>
                  Garder la photo
                </button>
              </p>
            ) : (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="text-red-700 hover:text-red-800"
                onClick={() => onChange({ file: null, supprimer: true })}
              >
                Retirer la photo
              </Button>
            )
          ) : null}
        </div>
      </div>
    </Field>
  );
}
