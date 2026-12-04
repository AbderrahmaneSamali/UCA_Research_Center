import { cn } from "@/lib/utils";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Clock, Eye, EyeOff, Globe, X } from "lucide-react";
import { useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { EspaceLayout, PageTitle } from "@/components/espace/EspaceLayout";
import { AnnoncePreviewDialog } from "@/components/espace/AnnoncePreviewDialog";
import { FormDialog } from "@/components/espace/dialogs";
import { PreviewNotice, SitePreviewDialog } from "@/components/espace/PreviewDialog";
import { EmptyState, inputClass, notifyError } from "@/components/espace/form";
import { adminApi, formatDate, type AnnonceGestion } from "@/lib/centres-api";

const FILTRES = [
  { value: "", label: "Tous les statuts" },
  { value: "en_attente", label: "À valider" },
  { value: "publie", label: "Publiées" },
  { value: "refusee", label: "Refusées" },
  { value: "brouillon", label: "Brouillons" },
  { value: "masquee", label: "Masquées" },
];

function Statut({ annonce }: { annonce: AnnonceGestion }) {
  if (annonce.masquee) return <span className="text-red-700">Masquée</span>;
  switch (annonce.statut) {
    case "en_attente":
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 font-medium text-amber-900">
          <Clock className="size-3" /> À valider
        </span>
      );
    case "publie":
      return <span className="text-emerald-700">Publiée le {formatDate(annonce.publie_at)}</span>;
    case "refusee":
      return <span className="text-red-700">Refusée</span>;
    default:
      return <span className="text-muted-foreground">Brouillon</span>;
  }
}

export default function AdminAnnoncesPage() {
  const queryClient = useQueryClient();
  const [params, setParams] = useSearchParams();
  const statut = params.get("statut") ?? "";
  const [centreId, setCentreId] = useState("");
  const [relue, setRelue] = useState<AnnonceGestion | null>(null);
  const [surLeSite, setSurLeSite] = useState<AnnonceGestion | null>(null);
  const [refus, setRefus] = useState<AnnonceGestion | null>(null);
  const [motif, setMotif] = useState("");
  const [busy, setBusy] = useState(false);

  const key = ["admin", "annonces", statut, centreId];
  const { data, isLoading } = useQuery({
    queryKey: key,
    queryFn: () => adminApi.annonces({ statut: statut || undefined, centre_id: centreId ? Number(centreId) : undefined }),
  });
  const { data: centres } = useQuery({ queryKey: ["admin", "centres", undefined], queryFn: () => adminApi.centres() });

  const actualiser = async () => {
    await queryClient.invalidateQueries({ queryKey: ["admin", "annonces"] });
    await queryClient.invalidateQueries({ queryKey: ["admin", "dashboard"] });
  };

  const choisirStatut = (valeur: string) => {
    const next = new URLSearchParams(params);
    if (valeur) next.set("statut", valeur);
    else next.delete("statut");
    setParams(next, { replace: true });
  };

  const basculer = async (id: number, masquee: boolean) => {
    try {
      const res = await adminApi.visibiliteAnnonce(id, masquee);
      toast.success(res.message);
      await actualiser();
    } catch (error) {
      notifyError(error);
    }
  };

  const valider = async (annonce: AnnonceGestion) => {
    setBusy(true);
    try {
      const res = await adminApi.decisionAnnonce(annonce.id, { decision: "valider" });
      toast.success(res.message);
      setRelue(null);
      await actualiser();
    } catch (error) {
      notifyError(error);
    } finally {
      setBusy(false);
    }
  };

  const ouvrirRefus = (annonce: AnnonceGestion) => {
    setRelue(null);
    setMotif(annonce.motif_refus ?? "");
    setRefus(annonce);
  };

  const refuser = async () => {
    if (!refus) return;
    setBusy(true);
    try {
      const res = await adminApi.decisionAnnonce(refus.id, { decision: "refuser", motif });
      toast.success(res.message);
      setRefus(null);
      await actualiser();
    } catch (error) {
      notifyError(error);
    } finally {
      setBusy(false);
    }
  };

  const annonces = data?.data ?? [];
  const enAttente = data?.en_attente ?? 0;

  return (
    <EspaceLayout>
      <PageTitle
        title="Annonces"
        subtitle="Les annonces des responsables ne paraissent sur le site qu’après votre validation. Relisez-les, puis validez-les ou refusez-les en indiquant le motif ; le responsable est prévenu par e-mail."
      />

      {enAttente > 0 && statut !== "en_attente" ? (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950">
          <span className="inline-flex items-center gap-2 font-medium">
            <Clock className="size-4" />
            {enAttente === 1 ? "1 annonce attend votre validation." : `${enAttente} annonces attendent votre validation.`}
          </span>
          <Button size="sm" variant="outline" onClick={() => choisirStatut("en_attente")}>
            Les afficher
          </Button>
        </div>
      ) : null}

      <div className="mb-4 flex flex-wrap gap-3">
        <select className={cn(inputClass, "w-auto")} aria-label="Filtrer par centre" value={centreId} onChange={(e) => setCentreId(e.target.value)}>
          <option value="">Tous les centres</option>
          {(centres?.data ?? []).map((c) => (
            <option key={c.id} value={c.id}>
              {c.acronyme || c.nom}
            </option>
          ))}
        </select>
        <select className={cn(inputClass, "w-auto")} aria-label="Filtrer par statut" value={statut} onChange={(e) => choisirStatut(e.target.value)}>
          {FILTRES.map((f) => (
            <option key={f.value} value={f.value}>
              {f.label}
            </option>
          ))}
        </select>
      </div>

      {isLoading ? (
        <p className="text-sm text-muted-foreground">Chargement des annonces…</p>
      ) : annonces.length === 0 ? (
        <EmptyState>
          {statut === "en_attente"
            ? "Aucune annonce n’attend de validation."
            : statut || centreId
              ? "Aucune annonce ne correspond à ces filtres."
              : "Aucune annonce envoyée par les centres pour le moment."}
        </EmptyState>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-[var(--line)] bg-[var(--surface)]">
          <table className="w-full text-sm">
            <thead className="bg-[var(--paper)] text-left text-xs uppercase tracking-wide text-muted-foreground">
              <tr>
                <th className="px-4 py-3">Annonce</th>
                <th className="px-4 py-3">Centre</th>
                <th className="px-4 py-3">Statut</th>
                <th className="px-4 py-3">Auteur</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              {annonces.map((a) => (
                <tr key={a.id} className={cn("border-t border-[var(--soft-line)]", a.statut === "en_attente" && "bg-amber-50/40")}>
                  <td className="px-4 py-3">
                    <span className="block text-xs text-muted-foreground">{a.type_label}</span>
                    <button
                      type="button"
                      className="text-left font-medium text-[var(--ink)] hover:text-[var(--deep-clay)] hover:underline"
                      onClick={() => setRelue(a)}
                    >
                      {a.titre}
                    </button>
                    {a.statut === "en_attente" && a.soumise_at ? (
                      <span className="block text-xs text-muted-foreground">Envoyée le {formatDate(a.soumise_at)}</span>
                    ) : null}
                  </td>
                  <td className="px-4 py-3 text-xs">{a.centre?.acronyme || a.centre?.nom}</td>
                  <td className="px-4 py-3 text-xs">
                    <Statut annonce={a} />
                  </td>
                  <td className="px-4 py-3 text-xs text-muted-foreground">{a.auteur ?? "—"}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-right">
                    <div className="inline-flex flex-wrap justify-end gap-1">
                      {a.statut === "en_attente" ? (
                        <>
                          <Button size="sm" variant="ghost" onClick={() => setRelue(a)}>
                            Relire
                          </Button>
                          <Button size="sm" disabled={busy} onClick={() => valider(a)}>
                            <Check /> Valider
                          </Button>
                          <Button size="sm" variant="outline" className="text-red-700" onClick={() => ouvrirRefus(a)}>
                            <X /> Refuser
                          </Button>
                        </>
                      ) : null}
                      {a.statut === "publie" && !a.masquee && a.centre ? (
                        <Button size="sm" variant="ghost" onClick={() => setSurLeSite(a)}>
                          <Globe /> Voir sur le site
                        </Button>
                      ) : null}
                      {a.statut === "publie" ? (
                        <Button size="sm" variant="outline" onClick={() => basculer(a.id, !a.masquee)}>
                          {a.masquee ? (
                            <>
                              <Eye /> Réafficher
                            </>
                          ) : (
                            <>
                              <EyeOff /> Masquer
                            </>
                          )}
                        </Button>
                      ) : null}
                      {a.statut === "refusee" || a.statut === "brouillon" ? (
                        <Button size="sm" variant="ghost" onClick={() => setRelue(a)}>
                          Relire
                        </Button>
                      ) : null}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Read the whole annonce, as it will appear, before deciding */}
      <AnnoncePreviewDialog
        annonce={relue}
        open={relue !== null}
        onOpenChange={(o) => !o && setRelue(null)}
        eyebrow={
          relue
            ? `Relecture · ${relue.centre?.acronyme || relue.centre?.nom || "Université"}${relue.auteur ? ` · par ${relue.auteur}` : ""}`
            : "Relecture"
        }
        notices={
          relue?.statut === "refusee" && relue.motif_refus ? (
            <PreviewNotice tone="error">Motif du refus : {relue.motif_refus}</PreviewNotice>
          ) : null
        }
        actions={
          relue?.statut === "en_attente" ? (
            <>
              <Button variant="outline" className="text-red-700" onClick={() => ouvrirRefus(relue)}>
                <X /> Refuser
              </Button>
              <Button disabled={busy} onClick={() => valider(relue)}>
                <Check /> {busy ? "Publication…" : "Valider et publier"}
              </Button>
            </>
          ) : null
        }
      />

      <SitePreviewDialog
        open={surLeSite !== null}
        onOpenChange={(o) => !o && setSurLeSite(null)}
        path={`/actualites?annonce=${surLeSite?.slug ?? ""}`}
        tabHref={`/actualites?annonce=${surLeSite?.slug ?? ""}`}
        eyebrow="En ligne · actualités"
        title={surLeSite?.titre ?? ""}
        description="L’annonce telle qu’elle paraît aujourd’hui sur le site."
      />

      <FormDialog
        open={refus !== null}
        onOpenChange={(o) => !o && setRefus(null)}
        title="Refuser l’annonce"
        description={refus ? `« ${refus.titre} » ne paraîtra pas sur le site. Le responsable reçoit votre motif par e-mail et peut corriger l’annonce.` : undefined}
      >
        <form
          className="grid gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            void refuser();
          }}
        >
          <label className="grid gap-1.5 text-sm font-medium">
            Motif
            <textarea
              className={cn(inputClass, "min-h-28 font-normal")}
              required
              maxLength={2000}
              value={motif}
              placeholder="Par exemple : ajoutez la date et le lieu du séminaire."
              onChange={(e) => setMotif(e.target.value)}
            />
          </label>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setRefus(null)}>
              Annuler
            </Button>
            <Button type="submit" disabled={busy || !motif.trim()} className="bg-red-700 text-white hover:bg-red-800">
              {busy ? "Envoi…" : "Refuser l’annonce"}
            </Button>
          </div>
        </form>
      </FormDialog>
    </EspaceLayout>
  );
}
