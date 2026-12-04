import { useQuery } from "@tanstack/react-query";
import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { EspaceLayout, PageTitle } from "@/components/espace/EspaceLayout";
import { EmptyState } from "@/components/espace/form";
import { accord } from "@/components/research/format";
import { adminApi, formatDate } from "@/lib/centres-api";

function Stat({ label, value, hint, to }: { label: string; value: number | string; hint?: string; to?: string }) {
  const body = (
    <div className="h-full rounded-xl border border-[var(--line)] bg-[var(--surface)] p-5 transition hover:border-[var(--clay)]">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="mt-1 font-heading text-3xl font-medium text-[var(--ink)]">{value}</p>
      {hint ? <p className="mt-1 text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  );
  return to ? <Link to={to}>{body}</Link> : body;
}

export default function AdminDashboardPage() {
  const { data, isLoading } = useQuery({ queryKey: ["admin", "dashboard"], queryFn: adminApi.dashboard });

  return (
    <EspaceLayout>
      <PageTitle title="Tableau de bord" subtitle="Vue d’ensemble du portail des centres thématiques." />
      {isLoading || !data ? (
        <p className="text-sm text-muted-foreground">Chargement du tableau de bord…</p>
      ) : (
        <div className="space-y-8">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Stat
              label={accord(data.centres.total, "Centre")}
              value={data.centres.total}
              hint={`${data.centres.publies} ${accord(data.centres.publies, "publié")} sur le site`}
              to="/admin/centres"
            />
            <Stat
              label={accord(data.centres.par_statut.soumis, "Fiche à valider", "Fiches à valider")}
              value={data.centres.par_statut.soumis}
              hint={`${data.centres.par_statut.en_revision} en cours de correction`}
              to="/admin/centres?statut=soumis"
            />
            <Stat
              label={accord(data.comptes.responsables, "Responsable")}
              value={data.comptes.responsables}
              hint={`${data.comptes.invitations_en_attente} ${accord(data.comptes.invitations_en_attente, "invitation")} en attente`}
              to="/admin/comptes"
            />
            <Stat
              label={accord(data.annonces.en_attente, "Annonce à valider", "Annonces à valider")}
              value={data.annonces.en_attente}
              hint="Envoyées par les responsables"
              to="/admin/annonces?statut=en_attente"
            />
            <Stat
              label={accord(data.annonces.publiees, "Annonce publiée", "Annonces publiées")}
              value={data.annonces.publiees}
              hint={`${data.annonces.brouillons} ${accord(data.annonces.brouillons, "brouillon")}`}
              to="/admin/annonces"
            />
            <Stat label={accord(data.chercheurs, "Chercheur déclaré", "Chercheurs déclarés")} value={data.chercheurs} />
            <Stat label={accord(data.doctorants, "Doctorant déclaré", "Doctorants déclarés")} value={data.doctorants} />
            <Stat label={accord(data.centres.par_statut.brouillon, "Fiche en brouillon", "Fiches en brouillon")} value={data.centres.par_statut.brouillon} />
            <Stat label={accord(data.comptes.admins, "Administrateur")} value={data.comptes.admins} />
          </div>

          <section>
            <h2 className="mb-3 font-heading text-lg font-medium text-[var(--ink)]">Fiches en attente de validation</h2>
            {data.a_valider.length === 0 ? (
              <EmptyState>Aucune fiche en attente de validation.</EmptyState>
            ) : (
              <ul className="divide-y divide-[var(--soft-line)] rounded-xl border border-[var(--line)] bg-[var(--surface)]">
                {data.a_valider.map((c) => (
                  <li key={c.id}>
                    <Link to={`/admin/centres/${c.id}`} className="flex items-center justify-between gap-3 px-5 py-3 hover:bg-white">
                      <span>
                        <span className="font-medium text-[var(--ink)]">{c.acronyme ? `${c.acronyme} — ` : ""}{c.nom}</span>
                        <span className="block text-xs text-muted-foreground">Soumise le {formatDate(c.soumis_at, true)}</span>
                      </span>
                      <ArrowRight className="size-4 text-muted-foreground" />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}
    </EspaceLayout>
  );
}
