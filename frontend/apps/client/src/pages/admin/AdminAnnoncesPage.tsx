import { cn } from "@/lib/utils";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Eye, EyeOff } from "lucide-react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { EspaceLayout, PageTitle } from "@/components/espace/EspaceLayout";
import { EmptyState, inputClass, notifyError } from "@/components/espace/form";
import { adminApi, formatDate } from "@/lib/centres-api";

export default function AdminAnnoncesPage() {
  const queryClient = useQueryClient();
  const [statut, setStatut] = useState("");
  const [centreId, setCentreId] = useState("");
  const key = ["admin", "annonces", statut, centreId];
  const { data, isLoading } = useQuery({
    queryKey: key,
    queryFn: () => adminApi.annonces({ statut: statut || undefined, centre_id: centreId ? Number(centreId) : undefined }),
  });
  const { data: centres } = useQuery({ queryKey: ["admin", "centres", undefined], queryFn: () => adminApi.centres() });

  const basculer = async (id: number, masquee: boolean) => {
    try {
      const res = await adminApi.visibiliteAnnonce(id, masquee);
      toast.success(res.message);
      await queryClient.invalidateQueries({ queryKey: ["admin", "annonces"] });
    } catch (error) {
      notifyError(error);
    }
  };

  const annonces = data?.data ?? [];

  return (
    <EspaceLayout>
      <PageTitle
        title="Annonces"
        subtitle="Les responsables publient leurs annonces sans validation. Vous pouvez masquer une annonce du site, puis la réafficher."
      />
      <div className="mb-4 flex flex-wrap gap-3">
        <select className={cn(inputClass, "w-auto")} aria-label="Filtrer par centre" value={centreId} onChange={(e) => setCentreId(e.target.value)}>
          <option value="">Tous les centres</option>
          {(centres?.data ?? []).map((c) => (
            <option key={c.id} value={c.id}>
              {c.acronyme || c.nom}
            </option>
          ))}
        </select>
        <select className={cn(inputClass, "w-auto")} aria-label="Filtrer par statut" value={statut} onChange={(e) => setStatut(e.target.value)}>
          <option value="">Tous les statuts</option>
          <option value="publie">Publiées</option>
          <option value="brouillon">Brouillons</option>
          <option value="masquee">Masquées</option>
        </select>
      </div>
      {isLoading ? (
        <p className="text-sm text-muted-foreground">Chargement des annonces…</p>
      ) : annonces.length === 0 ? (
        <EmptyState>{statut || centreId ? "Aucune annonce ne correspond à ces filtres." : "Aucune annonce publiée par les centres pour le moment."}</EmptyState>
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
                <tr key={a.id} className="border-t border-[var(--soft-line)]">
                  <td className="px-4 py-3">
                    <span className="block text-xs text-muted-foreground">{a.type_label}</span>
                    <span className="font-medium text-[var(--ink)]">{a.titre}</span>
                  </td>
                  <td className="px-4 py-3 text-xs">{a.centre?.acronyme || a.centre?.nom}</td>
                  <td className="px-4 py-3 text-xs">
                    {a.masquee ? (
                      <span className="text-red-700">Masquée</span>
                    ) : a.statut === "publie" ? (
                      <span className="text-emerald-700">Publiée le {formatDate(a.publie_at)}</span>
                    ) : (
                      <span className="text-muted-foreground">Brouillon</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-xs text-muted-foreground">{a.auteur ?? "—"}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-right">
                    {a.statut === "publie" && !a.masquee && a.centre ? (
                      <Button asChild size="sm" variant="ghost">
                        <Link to={`/actualites?annonce=${a.slug}`} target="_blank">
                          Voir sur le site
                          <span className="sr-only">(nouvel onglet)</span>
                        </Link>
                      </Button>
                    ) : null}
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
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </EspaceLayout>
  );
}
