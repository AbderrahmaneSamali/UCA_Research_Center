import { cn } from "@/lib/utils";
import { useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Search } from "lucide-react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { FormDialog } from "@/components/espace/dialogs";
import { EspaceLayout, PageTitle } from "@/components/espace/EspaceLayout";
import { EmptyState, inputClass, StatutBadge, useFieldErrors } from "@/components/espace/form";
import { compte } from "@/components/research/format";
import { adminApi, formatDate, STATUTS_CENTRE_COURTS, type StatutCentre } from "@/lib/centres-api";
import { CentreFormFields, centreFormVide, toPayload, type CentreFormState } from "./CentreFormFields";

export default function AdminCentresPage() {
  const [params, setParams] = useSearchParams();
  const statut = (params.get("statut") as StatutCentre) || undefined;
  const [q, setQ] = useState("");
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const { data, isLoading } = useQuery({
    queryKey: ["admin", "centres", statut],
    queryFn: () => adminApi.centres({ statut }),
  });
  const { data: users } = useQuery({
    queryKey: ["admin", "users", "responsable"],
    queryFn: () => adminApi.users({ role: "responsable" }),
  });

  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<CentreFormState>(centreFormVide);
  const [busy, setBusy] = useState(false);
  const { errors, handle, clear } = useFieldErrors();

  const centres = (data?.data ?? []).filter((c) =>
    `${c.nom} ${c.acronyme ?? ""}`.toLocaleLowerCase("fr").includes(q.toLocaleLowerCase("fr")),
  );

  const create = async (event: FormEvent) => {
    event.preventDefault();
    clear();
    setBusy(true);
    try {
      const res = await adminApi.createCentre(toPayload(form));
      toast.success(res.message);
      setOpen(false);
      setForm(centreFormVide);
      await queryClient.invalidateQueries({ queryKey: ["admin"] });
      navigate(`/admin/centres/${res.data.id}`);
    } catch (error) {
      handle(error);
    } finally {
      setBusy(false);
    }
  };

  return (
    <EspaceLayout>
      <PageTitle
        title="Centres"
        subtitle="Créez les centres, affectez leurs responsables et validez les fiches avant publication."
        actions={
          <Button onClick={() => { clear(); setOpen(true); }}>
            <Plus /> Nouveau centre
          </Button>
        }
      />

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <label className="relative w-full max-w-xs">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <input className={cn(inputClass, "pl-9")} type="search" aria-label="Rechercher un centre" placeholder="Nom ou acronyme…" value={q} onChange={(e) => setQ(e.target.value)} />
        </label>
        <div className="flex flex-wrap gap-1">
          {([undefined, "brouillon", "soumis", "en_revision", "valide"] as (StatutCentre | undefined)[]).map((s) => (
            <button
              key={s ?? "tous"}
              type="button"
              onClick={() => setParams(s ? { statut: s } : {})}
              className={`rounded-full border px-3 py-1 text-xs ${statut === s ? "border-[var(--deep-clay)] bg-[var(--deep-clay)] text-white" : "border-[var(--line)] bg-white"}`}
            >
              {s ? STATUTS_CENTRE_COURTS[s] : "Tous"}
            </button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <p className="text-sm text-muted-foreground">Chargement des centres…</p>
      ) : centres.length === 0 ? (
        <EmptyState>{q || statut ? "Aucun centre ne correspond à ces critères." : "Aucun centre. Créez le premier avec « Nouveau centre »."}</EmptyState>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-[var(--line)] bg-[var(--surface)]">
          <table className="w-full text-sm">
            <thead className="bg-[var(--paper)] text-left text-xs uppercase tracking-wide text-muted-foreground">
              <tr>
                <th className="px-4 py-3">Centre</th>
                <th className="px-4 py-3">Responsables</th>
                <th className="px-4 py-3">Statut</th>
                <th className="px-4 py-3">Contenu</th>
                <th className="px-4 py-3">En ligne</th>
              </tr>
            </thead>
            <tbody>
              {centres.map((c) => (
                <tr key={c.id} className="border-t border-[var(--soft-line)] hover:bg-white">
                  <td className="px-4 py-3">
                    <Link to={`/admin/centres/${c.id}`} className="font-medium text-[var(--ink)] hover:underline">
                      {c.acronyme ? <span className="text-[var(--clay)]">{c.acronyme} · </span> : null}
                      {c.nom}
                    </Link>
                    <span className="block text-xs text-muted-foreground">/centres/{c.slug}</span>
                  </td>
                  <td className="px-4 py-3 text-xs">
                    {c.responsables.length === 0 ? (
                      <span className="text-amber-700">Aucun</span>
                    ) : (
                      c.responsables.map((r) => <span key={r.id} className="block">{r.name}</span>)
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <StatutBadge statut={c.statut} short />
                    {c.statut === "soumis" ? (
                      <span className="block pt-1 text-xs text-muted-foreground">le {formatDate(c.soumis_at)}</span>
                    ) : null}
                  </td>
                  <td className="px-4 py-3 text-xs text-muted-foreground">
                    {[
                      compte(c.compteurs.axes, "axe"),
                      compte(c.compteurs.membres, "chercheur"),
                      compte(c.compteurs.doctorants, "doctorant"),
                      compte(c.compteurs.annonces, "annonce"),
                    ].join(" · ")}
                  </td>
                  <td className="px-4 py-3 text-xs">
                    {c.est_publie && c.est_visible ? (
                      <span className="text-emerald-700">Oui · {formatDate(c.publie_at)}</span>
                    ) : c.est_publie ? (
                      <span className="text-muted-foreground">Masqué</span>
                    ) : (
                      <span className="text-muted-foreground">Non</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <FormDialog open={open} onOpenChange={setOpen} title="Nouveau centre" description="Les responsables du centre compléteront ensuite sa fiche depuis leur espace." wide>
        <form onSubmit={create} className="space-y-5">
          <CentreFormFields form={form} setForm={setForm} errors={errors} responsables={users?.data ?? []} />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Annuler
            </Button>
            <Button type="submit" disabled={busy}>
              {busy ? "Création…" : "Créer le centre"}
            </Button>
          </div>
        </form>
      </FormDialog>
    </EspaceLayout>
  );
}
