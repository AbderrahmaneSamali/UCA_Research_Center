import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { CalendarDays, Clock, Eye, EyeOff, ImageIcon, Pencil, Plus, Trash2, XCircle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useCentresAuth } from "@/hooks/useCentresAuth";
import {
  espaceApi,
  formatDate,
  TYPES_ANNONCE,
  type AnnonceGestion,
  type AnnoncePublique,
  type CentreEdition,
  type TypeAnnonce,
} from "@/lib/centres-api";
import { AnnoncePreviewDialog } from "../AnnoncePreviewDialog";
import { ConfirmAction, FormDialog } from "../dialogs";
import { EmptyState, Field, FormattingHint, inputClass, notifyError, SectionCard, useFieldErrors } from "../form";
import { RichTextField } from "../RichTextEditor";

type AnnonceForm = {
  type: TypeAnnonce;
  titre: string;
  resume: string;
  description: string;
  date_evenement: string;
  lieu: string;
  lien_externe: string;
  photo_alt: string;
};

const vide: AnnonceForm = {
  type: "scientifiques",
  titre: "",
  resume: "",
  description: "",
  date_evenement: "",
  lieu: "",
  lien_externe: "",
  photo_alt: "",
};

/**
 * 8. Annonces. Le responsable les envoie à l'administration, qui les valide
 * avant leur publication sur le site. Un administrateur publie directement.
 */
export function AnnoncesSection({ centre }: { centre: CentreEdition }) {
  const queryClient = useQueryClient();
  const { user } = useCentresAuth();
  // An administrator who runs a centre publishes without validation.
  const publieDirectement = user?.role === "admin";
  const libellePublier = publieDirectement ? "Publier" : "Envoyer pour validation";
  const key = ["espace-annonces", centre.id];
  const { data, isLoading } = useQuery({ queryKey: key, queryFn: () => espaceApi.annonces(centre.id) });
  const annonces = data?.data ?? [];

  const [editing, setEditing] = useState<AnnonceGestion | "new" | null>(null);
  const [form, setForm] = useState<AnnonceForm>(vide);
  const [photo, setPhoto] = useState<File | null>(null);
  const [supprimerPhoto, setSupprimerPhoto] = useState(false);
  const [busy, setBusy] = useState(false);
  const { errors, handle, clear } = useFieldErrors();
  const [apercu, setApercu] = useState<AnnoncePublique | null>(null);
  const [apercuOuvert, setApercuOuvert] = useState(false);

  // A photo chosen but not uploaded yet still shows in the preview.
  const photoLocale = useMemo(() => (photo ? URL.createObjectURL(photo) : null), [photo]);
  useEffect(() => () => {
    if (photoLocale) URL.revokeObjectURL(photoLocale);
  }, [photoLocale]);

  const montrer = (annonce: AnnoncePublique) => {
    setApercu(annonce);
    setApercuOuvert(true);
  };

  /** The annonce being edited, as the news page would show it. */
  const depuisFormulaire = (): AnnoncePublique => {
    const existante = editing && editing !== "new" ? editing : null;
    return {
      id: existante?.id ?? 0,
      slug: existante?.slug ?? "",
      type: form.type,
      type_label: TYPES_ANNONCE[form.type],
      titre: form.titre.trim() || "Titre de l’annonce",
      resume: form.resume.trim() || null,
      description: form.description || null,
      photo_url: photoLocale ?? (supprimerPhoto ? null : (existante?.photo_url ?? null)),
      photo_alt: form.photo_alt || null,
      date_evenement: form.date_evenement || null,
      lieu: form.lieu.trim() || null,
      lien_externe: form.lien_externe.trim() || null,
      publie_at: existante?.publie_at ?? new Date().toISOString(),
      centre: { slug: centre.slug, nom: centre.nom, acronyme: centre.acronyme },
    };
  };

  const refresh = () => queryClient.invalidateQueries({ queryKey: key });

  const ouvrir = (a: AnnonceGestion | "new") => {
    clear();
    setPhoto(null);
    setSupprimerPhoto(false);
    setEditing(a);
    setForm(
      a === "new"
        ? vide
        : {
            type: a.type,
            titre: a.titre,
            resume: a.resume ?? "",
            description: a.description ?? "",
            date_evenement: a.date_evenement ?? "",
            lieu: a.lieu ?? "",
            lien_externe: a.lien_externe ?? "",
            photo_alt: a.photo_alt ?? "",
          },
    );
  };

  const envoyer = async (statut: "brouillon" | "publie", event?: FormEvent) => {
    event?.preventDefault();
    if (!editing) return;
    clear();
    setBusy(true);
    const fd = new FormData();
    for (const [k, v] of Object.entries(form)) fd.append(k, v);
    fd.append("statut", statut);
    if (photo) fd.append("photo", photo);
    if (supprimerPhoto) fd.append("supprimer_photo", "1");
    try {
      const res =
        editing === "new"
          ? await espaceApi.creerAnnonce(centre.id, fd)
          : await espaceApi.modifierAnnonce(editing.id, fd);
      toast.success(res.message);
      setEditing(null);
      await refresh();
    } catch (error) {
      handle(error);
    } finally {
      setBusy(false);
    }
  };

  const basculer = async (a: AnnonceGestion) => {
    const fd = new FormData();
    fd.append("type", a.type);
    fd.append("titre", a.titre);
    for (const k of ["resume", "description", "date_evenement", "lieu", "lien_externe", "photo_alt"] as const) {
      fd.append(k, a[k] ?? "");
    }
    const enLigneOuEnvoyee = a.statut === "publie" || a.statut === "en_attente";
    fd.append("statut", enLigneOuEnvoyee ? "brouillon" : "publie");
    try {
      const res = await espaceApi.modifierAnnonce(a.id, fd);
      toast.success(res.message);
      await refresh();
    } catch (error) {
      notifyError(error);
    }
  };

  const supprimer = async (a: AnnonceGestion) => {
    try {
      const res = await espaceApi.supprimerAnnonce(a.id);
      toast.success(res.message);
      await refresh();
    } catch (error) {
      notifyError(error);
    }
  };

  const set = (k: keyof AnnonceForm) => (e: { target: { value: string } }) => setForm({ ...form, [k]: e.target.value });

  return (
    <SectionCard
      title="8. Annonces"
      description={
        publieDirectement
          ? "En tant qu’administrateur, vos annonces paraissent tout de suite dans les actualités du site."
          : "Chaque annonce est relue par l’administration avant de paraître dans les actualités du site. Une annonce modifiée repasse par cette validation. Vous recevez un e-mail à chaque décision."
      }
      actions={
        <Button onClick={() => ouvrir("new")}>
          <Plus /> Nouvelle annonce
        </Button>
      }
    >
      {isLoading ? (
        <p className="text-sm text-muted-foreground">Chargement des annonces…</p>
      ) : annonces.length === 0 ? (
        <EmptyState>Aucune annonce. Annoncez un séminaire, une conférence, un appel à projets…</EmptyState>
      ) : (
        <ul className="space-y-3">
          {annonces.map((a) => (
            <li key={a.id} className="flex flex-col gap-3 rounded-lg border border-[var(--line)] bg-white p-4 sm:flex-row">
              <div className="size-20 shrink-0 overflow-hidden rounded-md bg-muted">
                {a.photo_url ? (
                  <img src={a.photo_url} alt="" className="size-full object-cover" />
                ) : (
                  <div className="flex size-full items-center justify-center text-muted-foreground">
                    <ImageIcon className="size-5" />
                  </div>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="rounded-full bg-[var(--secondary)] px-2 py-0.5">{a.type_label}</span>
                  <StatutBadge annonce={a} />
                  {a.masquee ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2 py-0.5 text-red-800">
                      <EyeOff className="size-3" /> Masquée par l’administration
                    </span>
                  ) : null}
                  {a.date_evenement ? (
                    <span className="inline-flex items-center gap-1 text-muted-foreground">
                      <CalendarDays className="size-3" /> {formatDate(a.date_evenement)}
                    </span>
                  ) : null}
                </div>
                <h3 className="mt-1 font-semibold text-[var(--ink)]">{a.titre}</h3>
                {a.resume ? <p className="line-clamp-2 text-sm text-muted-foreground">{a.resume}</p> : null}
                {a.statut === "refusee" && a.motif_refus ? (
                  <p className="mt-2 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-900">
                    <span className="font-medium">Motif de l’administration : </span>
                    {a.motif_refus}
                  </p>
                ) : null}
              </div>
              <div className="flex shrink-0 flex-wrap items-start gap-1">
                <Button size="sm" variant="outline" onClick={() => basculer(a)}>
                  {a.statut === "publie" ? "Dépublier" : a.statut === "en_attente" ? "Annuler l’envoi" : libellePublier}
                </Button>
                <Button size="icon-sm" variant="ghost" aria-label={`Aperçu de l’annonce « ${a.titre} »`} title="Aperçu" onClick={() => montrer(a)}>
                  <Eye />
                </Button>
                <Button size="icon-sm" variant="ghost" aria-label={`Modifier l’annonce « ${a.titre} »`} onClick={() => ouvrir(a)}>
                  <Pencil />
                </Button>
                <ConfirmAction
                  title="Supprimer cette annonce ?"
                  description="Elle disparaîtra du site. Cette action ne peut pas être annulée."
                  confirmLabel="Supprimer"
                  destructive
                  onConfirm={() => supprimer(a)}
                  trigger={
                    <Button size="icon-sm" variant="ghost" aria-label={`Supprimer l’annonce « ${a.titre} »`} className="text-red-700">
                      <Trash2 />
                    </Button>
                  }
                />
              </div>
            </li>
          ))}
        </ul>
      )}

      <FormDialog
        open={editing !== null}
        onOpenChange={(o) => !o && setEditing(null)}
        title={editing === "new" ? "Nouvelle annonce" : "Modifier l’annonce"}
        wide
      >
        <form className="grid gap-4 sm:grid-cols-2" onSubmit={(e) => envoyer("publie", e)}>
          <Field label="Type d’annonce" required error={errors.type}>
            <select className={inputClass} value={form.type} onChange={set("type")}>
              {(Object.keys(TYPES_ANNONCE) as TypeAnnonce[]).map((t) => (
                <option key={t} value={t}>
                  {TYPES_ANNONCE[t]}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Date de l’événement" hint="Date d’un séminaire, d’une conférence, d’une clôture de candidatures…" error={errors.date_evenement}>
            <input className={inputClass} type="date" value={form.date_evenement} onChange={set("date_evenement")} />
          </Field>
          <Field label="Titre" required error={errors.titre} className="sm:col-span-2">
            <input className={inputClass} required value={form.titre} placeholder="Titre de l’annonce" onChange={set("titre")} />
          </Field>
          <Field label="Résumé" hint={`Une ou deux phrases affichées sur la carte de l’annonce · ${form.resume.length}/500 caractères`} error={errors.resume} className="sm:col-span-2">
            <textarea className={`${inputClass} min-h-16`} maxLength={500} value={form.resume} onChange={set("resume")} />
          </Field>
          <RichTextField
            label="Description"
            hint={<FormattingHint inline />}
            error={errors.description}
            className="sm:col-span-2"
            size="lg"
            maxLength={20000}
            value={form.description}
            placeholder="Programme, intervenants, modalités d’inscription… Utilisez la barre d’outils pour structurer le texte."
            onChange={(description) => setForm((f) => ({ ...f, description }))}
          />
          <Field label="Lieu" error={errors.lieu}>
            <input className={inputClass} value={form.lieu} onChange={set("lieu")} />
          </Field>
          <Field label="Lien externe" hint="Inscription, programme, page de l’événement…" error={errors.lien_externe}>
            <input className={inputClass} type="url" placeholder="https://" value={form.lien_externe} onChange={set("lien_externe")} />
          </Field>
          <Field label="Photo" hint="JPEG, PNG ou WebP · 5 Mo maximum." error={errors.photo}>
            <input className={inputClass} type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => setPhoto(e.target.files?.[0] ?? null)} />
          </Field>
          <Field label="Description de la photo" hint="Lue aux personnes qui ne voient pas l’image." error={errors.photo_alt}>
            <input className={inputClass} value={form.photo_alt} onChange={set("photo_alt")} />
          </Field>
          {editing !== "new" && editing?.photo_url && !photo && !supprimerPhoto ? (
            <p className="text-xs text-muted-foreground sm:col-span-2">
              Une photo est enregistrée.{" "}
              <button type="button" className="text-red-700 hover:underline" onClick={() => setSupprimerPhoto(true)}>
                La retirer
              </button>
            </p>
          ) : null}
          <div className="flex flex-wrap justify-end gap-2 pt-2 sm:col-span-2">
            <Button type="button" variant="ghost" onClick={() => setEditing(null)}>
              Annuler
            </Button>
            <Button type="button" variant="outline" onClick={() => montrer(depuisFormulaire())}>
              <Eye /> Aperçu
            </Button>
            <Button type="button" variant="outline" disabled={busy} onClick={() => envoyer("brouillon")}>
              Enregistrer en brouillon
            </Button>
            <Button type="submit" disabled={busy}>
              {busy ? "Envoi…" : libellePublier}
            </Button>
          </div>
        </form>
      </FormDialog>

      <AnnoncePreviewDialog
        annonce={apercu}
        open={apercuOuvert}
        onOpenChange={setApercuOuvert}
        eyebrow={editing ? "Aperçu · non enregistré" : "Aperçu de l’annonce"}
      />
    </SectionCard>
  );
}

function StatutBadge({ annonce }: { annonce: AnnonceGestion }) {
  switch (annonce.statut) {
    case "publie":
      return (
        <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-emerald-800">Publiée le {formatDate(annonce.publie_at)}</span>
      );
    case "en_attente":
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-amber-900">
          <Clock className="size-3" /> En attente de validation
        </span>
      );
    case "refusee":
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2 py-0.5 text-red-800">
          <XCircle className="size-3" /> Non validée
        </span>
      );
    default:
      return <span className="rounded-full bg-stone-100 px-2 py-0.5 text-stone-700">Brouillon</span>;
  }
}
