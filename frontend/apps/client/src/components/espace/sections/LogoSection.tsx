import { useLayoutEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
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

export function LogoSection({ centre, editable, busy, error, onPendingChange, saveAttachment }: Props) {
  const logo = centre.logo;
  const [file, setFile] = useState<File | null>(null);
  const [selection, setSelection] = useState(0);
  const [accent, setAccent] = useState<boolean | null>(null);
  const [status, setStatus] = useState("");
  const savedAccent = logo?.accent_actif ?? true;
  const useAccent = accent ?? savedAccent;
  const pending = Boolean(file) || useAccent !== savedAccent;

  useLayoutEffect(() => {
    onPendingChange(pending);
    return () => onPendingChange(false);
  }, [pending, onPendingChange]);

  function reset() {
    setFile(null);
    setSelection((previous) => previous + 1);
    setAccent(null);
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    setStatus("");
    const form = new FormData();
    if (file) form.append("logo", file);
    form.append("accent_actif", useAccent ? "1" : "0");
    if (await saveAttachment((revision) => espaceApi.logo(centre.id, form, revision))) {
      reset();
      setStatus("Logo du centre enregistré.");
    }
  }

  async function remove() {
    setStatus("");
    if (await saveAttachment((revision) => espaceApi.supprimerLogo(centre.id, revision))) {
      reset();
      setStatus("Logo retiré de la fiche.");
    }
  }

  return (
    <SectionCard title="Logo du centre (facultatif)" description="Le logo apparaît à côté du nom du centre dans l’en-tête de sa fiche.">
      {logo && (
        <img className="mb-4 h-24 w-24 rounded-lg border border-[var(--line)] bg-white object-contain p-2"
          src={apiUrl(logo.url)} alt="Logo enregistré du centre" />
      )}
      {editable && (
        <form className="space-y-4" onSubmit={save}>
          <Field label={logo ? "Remplacer le logo" : "Ajouter un logo"} hint="PNG ou JPEG · 2 Mo maximum · 2 048 px au maximum par côté." error={error}>
            <input key={selection} type="file" accept="image/png,image/jpeg,.png,.jpg,.jpeg"
              className={inputClass} disabled={busy}
              onChange={(event) => { setFile(event.target.files?.[0] ?? null); setStatus(""); }} />
          </Field>
          {(logo || file) && (
            <div className="space-y-1">
              <label className="inline-flex min-h-10 items-center gap-2 text-sm font-medium">
                <input type="checkbox" checked={useAccent} disabled={busy}
                  onChange={(event) => { setAccent(event.target.checked); setStatus(""); }} />
                Utiliser la couleur du logo sur la fiche
              </label>
              {logo && !file && (
                <p className="flex items-center gap-2 text-sm text-muted-foreground">
                  {logo.couleur ? (
                    <><span aria-hidden="true" className="size-4 rounded-full border border-black/15" style={{ backgroundColor: logo.couleur }} /> Couleur détectée {logo.couleur}</>
                  ) : "Logo monochrome. La fiche conserve ses couleurs habituelles."}
                </p>
              )}
            </div>
          )}
          <FormFooter status={<span role="status">{status || (pending ? "Modifications du logo non enregistrées." : "")}</span>}>
            {logo && <ConfirmAction title="Retirer le logo de la fiche ?" destructive confirmLabel="Retirer le logo"
              description="Le logo de la version publiée reste en ligne jusqu’à la prochaine validation."
              trigger={<Button type="button" variant="ghost" className="text-red-700 hover:text-red-800" disabled={busy}>Retirer le logo</Button>} onConfirm={remove} />}
            {pending && <Button type="button" variant="outline" disabled={busy} onClick={reset}>Annuler les modifications</Button>}
            <Button type="submit" disabled={busy || !pending}>{busy && pending ? "Enregistrement…" : "Enregistrer le logo"}</Button>
          </FormFooter>
        </form>
      )}
    </SectionCard>
  );
}
