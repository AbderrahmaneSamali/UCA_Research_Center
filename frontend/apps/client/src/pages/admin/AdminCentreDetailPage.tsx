import { useEffect, useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, CheckCircle2, Circle, Globe, PencilLine, Trash2 } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ConfirmAction } from "@/components/espace/dialogs";
import { SitePreviewDialog } from "@/components/espace/PreviewDialog";
import { EspaceLayout, PageTitle } from "@/components/espace/EspaceLayout";
import { Field, inputClass, notifyError, SectionCard, StatutBadge, useFieldErrors } from "@/components/espace/form";
import { compte } from "@/components/research/format";
import { adminApi, formatDate, STATUTS_CENTRE, type CentreEdition } from "@/lib/centres-api";
import { CentreFormFields, centreFormVide, toPayload, type CentreFormState } from "./CentreFormFields";

const SECTIONS_LIBELLES: Record<string, string> = {
  presentation: "Présentation",
  projet_federateur: "Projet fédérateur",
  axes: "Axes de recherche",
  membres: "Chercheurs",
  doctorants: "Doctorants",
  competences: "Compétences",
  partenariats: "Partenariats",
  rapport: "Production scientifique",
};

function versForm(c: CentreEdition): CentreFormState {
  return {
    ...centreFormVide,
    nom: c.nom,
    acronyme: c.acronyme ?? "",
    slug: c.slug,
    descripteur: c.descripteur ?? "",
    resume: c.resume ?? "",
    accent: c.accent,
    ordre: c.ordre,
    est_visible: c.est_visible,
    responsable_ids: c.responsables.map((r) => r.id),
  };
}

export default function AdminCentreDetailPage() {
  const { id } = useParams();
  const centreId = Number(id);
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const key = ["admin", "centre", centreId];

  const { data, isLoading, error } = useQuery({ queryKey: key, queryFn: () => adminApi.centre(centreId) });
  const { data: users } = useQuery({
    queryKey: ["admin", "users", "responsable"],
    queryFn: () => adminApi.users(),
  });
  const centre = data?.data;

  const [form, setForm] = useState<CentreFormState>(centreFormVide);
  const [commentaire, setCommentaire] = useState("");
  const [busy, setBusy] = useState(false);
  const [fichePublique, setFichePublique] = useState(false);
  const { errors, handle, clear } = useFieldErrors();

  useEffect(() => {
    if (centre) setForm(versForm(centre));
  }, [centre]);

  const maj = async (fresh: CentreEdition, message: string) => {
    queryClient.setQueryData(key, { data: fresh });
    await queryClient.invalidateQueries({ queryKey: ["admin", "centres"] });
    await queryClient.invalidateQueries({ queryKey: ["admin", "dashboard"] });
    toast.success(message);
  };

  const decision = async (statut: "valide" | "en_revision") => {
    if (statut === "en_revision" && !commentaire.trim()) {
      toast.error("Indiquez dans le commentaire ce que le responsable doit modifier.");
      return;
    }
    setBusy(true);
    try {
      const res = await adminApi.statut(centreId, { statut, commentaire: commentaire.trim() || undefined });
      setCommentaire("");
      await maj(res.data, res.message);
    } catch (e) {
      notifyError(e);
    } finally {
      setBusy(false);
    }
  };

  const saveSettings = async (event: FormEvent) => {
    event.preventDefault();
    clear();
    try {
      const res = await adminApi.updateCentre(centreId, toPayload(form));
      await maj(res.data, res.message);
    } catch (e) {
      handle(e);
    }
  };

  if (isLoading) {
    return (
      <EspaceLayout>
        <p className="text-sm text-muted-foreground">Chargement du centre…</p>
      </EspaceLayout>
    );
  }
  if (error || !centre) {
    return (
      <EspaceLayout>
        <p className="text-sm text-red-700">{(error as Error)?.message ?? "Centre introuvable."}</p>
      </EspaceLayout>
    );
  }

  return (
    <EspaceLayout>
      <Link to="/admin/centres" className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> Tous les centres
      </Link>
      <PageTitle
        title={
          <>
            {centre.acronyme ? <span className="mr-2 text-[var(--clay)]">{centre.acronyme}</span> : null}
            {centre.nom}
          </>
        }
        subtitle={<StatutBadge statut={centre.statut} />}
        actions={
          <>
            <Button asChild>
              <Link to={`/espace-centre/${centre.id}`}>
                <PencilLine /> Ouvrir la fiche
              </Link>
            </Button>
            {centre.est_publie ? (
              <Button variant="outline" onClick={() => setFichePublique(true)}>
                <Globe /> Fiche publique
              </Button>
            ) : null}
          </>
        }
      />

      <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
        <div className="space-y-6">
          <SectionCard
            title="Décision de validation"
            description={
              centre.statut === "soumis"
                ? `Fiche soumise le ${formatDate(centre.soumis_at, true)}. Relisez-la avec « Ouvrir la fiche », puis validez ou demandez des modifications.`
                : `Statut : ${STATUTS_CENTRE[centre.statut]}. Vous pouvez valider à tout moment pour publier la version actuelle de la fiche.`
            }
          >
            <div className="space-y-4">
              <Field label="Commentaire pour les responsables" hint="Obligatoire pour demander des modifications. Il est envoyé par e-mail et affiché dans l’espace des responsables du centre.">
                <textarea className={`${inputClass} min-h-28`} value={commentaire} onChange={(e) => setCommentaire(e.target.value)} />
              </Field>
              <div className="flex flex-wrap gap-2">
                <ConfirmAction
                  title="Valider et publier la fiche ?"
                  description="La version actuelle de la fiche sera publiée sur le site et remplacera la version précédente. Les responsables du centre sont prévenus par e-mail."
                  confirmLabel="Valider et publier"
                  onConfirm={() => decision("valide")}
                  trigger={
                    <Button disabled={busy} className="bg-emerald-700 text-white hover:bg-emerald-800">
                      <CheckCircle2 /> Valider et publier
                    </Button>
                  }
                />
                <Button variant="outline" disabled={busy} onClick={() => decision("en_revision")}>
                  Demander des modifications
                </Button>
              </div>
              {centre.est_publie ? (
                <p className="text-xs text-muted-foreground">
                  En ligne depuis le {formatDate(centre.publie_at, true)}.{" "}
                  <ConfirmAction
                    title="Retirer le centre du site ?"
                    description="La fiche est conservée mais n’apparaît plus sur le site tant qu’elle n’est pas validée de nouveau."
                    confirmLabel="Retirer du site"
                    destructive
                    onConfirm={async () => {
                      try {
                        const res = await adminApi.depublier(centreId);
                        await maj(res.data, res.message);
                      } catch (e) {
                        notifyError(e);
                      }
                    }}
                    trigger={
                      <button type="button" className="text-red-700 hover:underline">
                        Retirer du site
                      </button>
                    }
                  />
                </p>
              ) : null}
            </div>
          </SectionCard>

          <SectionCard title="Paramètres du centre">
            <form onSubmit={saveSettings} className="space-y-5">
              <CentreFormFields form={form} setForm={setForm} errors={errors} responsables={users?.data ?? []} />
              <Button type="submit">Enregistrer les paramètres</Button>
            </form>
          </SectionCard>

          <div className="rounded-xl border border-red-200 bg-red-50/50 p-5">
            <h2 className="font-semibold text-red-900">Supprimer le centre</h2>
            <p className="mt-1 text-sm text-red-900/80">
              Supprime la fiche, ses axes, ses chercheurs, ses doctorants, ses annonces et tous ses fichiers. Cette action ne peut pas être annulée.
            </p>
            <ConfirmAction
              title={`Supprimer définitivement « ${centre.nom} » ?`}
              description="Toutes les données du centre et ses fichiers seront effacés. Cette action ne peut pas être annulée."
              confirmLabel="Supprimer définitivement"
              destructive
              onConfirm={async () => {
                try {
                  const res = await adminApi.deleteCentre(centreId);
                  toast.success(res.message);
                  await queryClient.invalidateQueries({ queryKey: ["admin"] });
                  navigate("/admin/centres");
                } catch (e) {
                  notifyError(e);
                }
              }}
              trigger={
                <Button variant="outline" className="mt-3 border-red-300 text-red-800">
                  <Trash2 /> Supprimer le centre
                </Button>
              }
            />
          </div>
        </div>

        <aside className="space-y-6">
          <SectionCard title="Complétude de la fiche">
            <ul className="space-y-1.5 text-sm">
              {Object.entries(centre.completude.sections).map(([k, ok]) => (
                <li key={k} className="flex items-center gap-2">
                  {ok ? <CheckCircle2 className="size-4 text-emerald-600" /> : <Circle className="size-4 text-stone-300" />}
                  {SECTIONS_LIBELLES[k] ?? k}
                </li>
              ))}
            </ul>
            <p className="mt-3 text-xs text-muted-foreground">
              {[
                compte(centre.axes.length, "axe"),
                compte(centre.membres.length, "chercheur"),
                compte(centre.doctorants.length, "doctorant"),
                compte(centre.partenariats.length, "partenariat"),
              ].join(" · ")}
            </p>
          </SectionCard>

          <SectionCard title="Historique">
            {centre.commentaires.length === 0 ? (
              <p className="text-sm text-muted-foreground">Aucune décision pour le moment.</p>
            ) : (
              <ol className="space-y-3 text-sm">
                {centre.commentaires.map((c) => (
                  <li key={c.id} className="border-l-2 border-[var(--line)] pl-3">
                    <StatutBadge statut={c.statut} short />
                    <span className="block pt-1 text-xs text-muted-foreground">
                      {formatDate(c.date, true)} · {c.auteur ?? "—"}
                    </span>
                    {c.commentaire ? <p className="mt-1 whitespace-pre-wrap">{c.commentaire}</p> : null}
                  </li>
                ))}
              </ol>
            )}
          </SectionCard>
        </aside>
      </div>
      {centre.est_publie ? (
        <SitePreviewDialog
          open={fichePublique}
          onOpenChange={setFichePublique}
          path={`/centres/${centre.slug}`}
          tabHref={`/centres/${centre.slug}`}
          eyebrow="Fiche publique · en ligne"
          title={centre.nom}
          description="La version actuellement publiée sur le site."
        />
      ) : null}
    </EspaceLayout>
  );
}
