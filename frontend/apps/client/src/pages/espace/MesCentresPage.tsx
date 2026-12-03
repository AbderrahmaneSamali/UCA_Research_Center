import { useQuery } from "@tanstack/react-query";
import { ArrowRight } from "lucide-react";
import { Link, Navigate } from "react-router-dom";
import { EspaceLayout, PageTitle } from "@/components/espace/EspaceLayout";
import { EmptyState, StatutBadge } from "@/components/espace/form";
import { espaceApi } from "@/lib/centres-api";

export default function MesCentresPage() {
  const { data, isLoading, error } = useQuery({ queryKey: ["espace-centres"], queryFn: espaceApi.centres });
  const centres = data?.data ?? [];

  if (!isLoading && centres.length === 1) return <Navigate replace to={`/espace-centre/${centres[0].id}`} />;

  return (
    <EspaceLayout>
      <PageTitle title="Mes centres" subtitle="Choisissez la fiche à compléter." />
      {isLoading ? <p className="text-sm text-muted-foreground">Chargement…</p> : null}
      {error ? <p className="text-sm text-red-700">{(error as Error).message}</p> : null}
      {!isLoading && centres.length === 0 ? (
        <EmptyState>
          Aucun centre ne vous est encore attribué. Contactez l’administration du portail.
        </EmptyState>
      ) : null}
      <div className="grid gap-4 md:grid-cols-2">
        {centres.map((c) => (
          <Link
            key={c.id}
            to={`/espace-centre/${c.id}`}
            className="group rounded-xl border border-[var(--line)] bg-[var(--surface)] p-5 transition hover:border-[var(--clay)]"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-xs font-semibold uppercase tracking-wide text-[var(--clay)]">{c.acronyme}</span>
                <h2 className="font-heading text-lg font-semibold text-[var(--ink)]">{c.nom}</h2>
              </div>
              <StatutBadge statut={c.statut} short />
            </div>
            <p className="mt-3 text-sm text-muted-foreground">
              {c.compteurs.axes} axes · {c.compteurs.membres} membres · {c.compteurs.doctorants} doctorants ·{" "}
              {c.compteurs.annonces} annonces
            </p>
            <span className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-[var(--deep-clay)]">
              Ouvrir la fiche <ArrowRight className="size-4 transition group-hover:translate-x-0.5" />
            </span>
          </Link>
        ))}
      </div>
    </EspaceLayout>
  );
}
