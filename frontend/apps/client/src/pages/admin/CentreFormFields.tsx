import type { Accent, CentrePayload, CurrentUser } from "@/lib/centres-api";
import { Field, inputClass } from "@/components/espace/form";

export type CentreFormState = {
  nom: string;
  acronyme: string;
  slug: string;
  descripteur: string;
  resume: string;
  accent: Accent;
  ordre: number;
  est_visible: boolean;
  responsable_ids: number[];
};

export const centreFormVide: CentreFormState = {
  nom: "",
  acronyme: "",
  slug: "",
  descripteur: "",
  resume: "",
  accent: "clay",
  ordre: 0,
  est_visible: true,
  responsable_ids: [],
};

export function toPayload(f: CentreFormState): CentrePayload {
  return {
    nom: f.nom,
    acronyme: f.acronyme || null,
    slug: f.slug || null,
    descripteur: f.descripteur || null,
    resume: f.resume || null,
    accent: f.accent,
    ordre: f.ordre,
    est_visible: f.est_visible,
    responsable_ids: f.responsable_ids,
  };
}

export function CentreFormFields({
  form,
  setForm,
  errors,
  responsables,
}: {
  form: CentreFormState;
  setForm: (f: CentreFormState) => void;
  errors: Record<string, string>;
  responsables: CurrentUser[];
}) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label="Nom du centre" required error={errors.nom} className="sm:col-span-2">
        <input className={inputClass} required value={form.nom} onChange={(e) => setForm({ ...form, nom: e.target.value })} />
      </Field>
      <Field label="Acronyme" error={errors.acronyme}>
        <input className={inputClass} value={form.acronyme} placeholder="Ex. : D2T-M" onChange={(e) => setForm({ ...form, acronyme: e.target.value })} />
      </Field>
      <Field label="Adresse de la fiche" hint="Fin de l’adresse web, après /centres/. Laissée vide, elle est créée à partir de l’acronyme ou du nom." error={errors.slug}>
        <input
          className={inputClass}
          value={form.slug}
          placeholder="ex. d2t-m"
          onChange={(e) => setForm({ ...form, slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-") })}
        />
      </Field>
      <Field label="Descripteur" hint="Sous-titre court affiché au-dessus du nom du centre." error={errors.descripteur} className="sm:col-span-2">
        <input className={inputClass} value={form.descripteur} onChange={(e) => setForm({ ...form, descripteur: e.target.value })} />
      </Field>
      <Field label="Résumé" hint={`Deux ou trois phrases affichées sur la carte du centre · ${form.resume.length}/600 caractères`} error={errors.resume} className="sm:col-span-2">
        <textarea className={`${inputClass} min-h-20`} maxLength={600} value={form.resume} onChange={(e) => setForm({ ...form, resume: e.target.value })} />
      </Field>
      <Field label="Couleur d’accent" error={errors.accent}>
        <select className={inputClass} value={form.accent} onChange={(e) => setForm({ ...form, accent: e.target.value as Accent })}>
          <option value="clay">Argile</option>
          <option value="sand">Sable</option>
        </select>
      </Field>
      <Field label="Ordre d’affichage" hint="Les centres sont listés par ordre croissant, puis par nom." error={errors.ordre}>
        <input className={inputClass} type="number" min={0} value={form.ordre} onChange={(e) => setForm({ ...form, ordre: Number(e.target.value) })} />
      </Field>
      <fieldset className="space-y-2 sm:col-span-2">
        <legend className="text-sm font-medium">Responsables du centre</legend>
        {responsables.length === 0 ? (
          <p className="text-xs text-muted-foreground">Aucun compte. Créez-en un dans « Comptes ».</p>
        ) : (
          <div className="grid max-h-48 gap-1 overflow-y-auto rounded-md border border-input bg-white p-2 sm:grid-cols-2">
            {responsables.map((u) => (
              <label key={u.id} className="flex items-center gap-2 rounded px-2 py-1 text-sm hover:bg-muted">
                <input
                  type="checkbox"
                  checked={form.responsable_ids.includes(u.id)}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      responsable_ids: e.target.checked
                        ? [...form.responsable_ids, u.id]
                        : form.responsable_ids.filter((x) => x !== u.id),
                    })
                  }
                />
                <span>
                  {u.name}
                  {u.role === "admin" ? <span className="text-xs text-muted-foreground"> · administrateur</span> : null}{" "}
                  <span className="text-xs text-muted-foreground">{u.email}</span>
                </span>
              </label>
            ))}
          </div>
        )}
      </fieldset>
      <label className="flex items-center gap-2 text-sm sm:col-span-2">
        <input type="checkbox" checked={form.est_visible} onChange={(e) => setForm({ ...form, est_visible: e.target.checked })} />
        Afficher le centre sur le site une fois sa fiche validée
      </label>
    </div>
  );
}
