import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, ArrowLeft, CheckCircle2, Eye, Send, X } from "lucide-react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ConfirmAction } from "@/components/espace/dialogs";
import { getTabValue } from "@/components/espace/sections/useSectionDraft";
import { SiteLayout } from "@/components/research/SiteChrome";
import { useCentresAuth } from "@/hooks/useCentresAuth";
import { LaravelApiError } from "@/lib/api";
import { espaceApi } from "@/lib/centres-api";
import { FrancaisSeulement } from "@/lib/i18n";
import { CenterDetailContent } from "../research/CenterDetailPage";

const SECTIONS_TEXT = ["general", "presentation", "projet", "competences", "partenariats", "rapport"];

export default function ApercuDossierPage() {
  const centreId = Number(useParams().id);
  const { user } = useCentresAuth();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const client = useQueryClient();
  const [sending, setSending] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [message, setMessage] = useState("");
  const preview = useQuery({
    queryKey: ["apercu-dossier", user?.id, centreId],
    queryFn: ({ signal }) => espaceApi.apercu(centreId, signal),
    gcTime: 0,
    retry: false,
  });
  const data = preview.data;
  const separateTab = params.get("onglet") === "1";
  // Inside the editor's preview pop-up, which carries the notices and actions.
  const framed = params.get("cadre") === "1";
  const dossier = `/espace-centre/${centreId}`;
  const pending = SECTIONS_TEXT.find((section) => getTabValue(`uca:dossier:${user?.id}:${centreId}:${section}`));
  const back = pending ?? params.get("section");
  const retour = back ? `${dossier}?section=${encodeURIComponent(back)}` : dossier;

  async function submit() {
    if (!data || sending || preview.isFetching || pending) return;
    setSending(true);
    setMessage("");
    try {
      const result = await espaceApi.soumettre(centreId, data.revision);
      client.setQueryData(["espace-centre", user?.id, centreId], { data: result.data });
      void client.invalidateQueries({ queryKey: ["espace-centres"] });
      void client.invalidateQueries({ queryKey: ["admin"] });
      toast.success(result.message ?? "Fiche envoyée pour validation.");
      if (separateTab) setSubmitted(true);
      else navigate(retour, { replace: true });
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Impossible de soumettre la fiche.");
      if (error instanceof LaravelApiError && (error.status === 409 || error.status === 422)) {
        await preview.refetch();
      }
    } finally {
      setSending(false);
    }
  }

  const notices = [
    data && !data.visible ? "Le centre est masqué sur le site : la fiche ne sera pas visible, même validée." : null,
    data && !data.completude.peut_soumettre ? "Des sections obligatoires restent à compléter avant l’envoi." : null,
    pending ? "Une section contient des modifications non enregistrées. Revenez à la fiche pour les enregistrer." : null,
  ].filter((notice): notice is string => Boolean(notice));

  // The preview shows the profile as managers wrote it: French only, no switch.
  return (
    <FrancaisSeulement>
    <SiteLayout>
      {framed ? null : (
      <section aria-labelledby="titre-apercu" className="border-b border-amber-200 bg-amber-50/80">
        <div className="page-container grid gap-x-8 gap-y-4 py-5 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-start">
          <div className="min-w-0">
            <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.08em] text-amber-900">
              <Eye className="size-3.5" aria-hidden="true" /> Aperçu privé
            </p>
            <h2 id="titre-apercu" className="mt-1.5 font-heading text-xl font-medium tracking-tight text-[var(--ink)]">
              Aperçu de la page publique
            </h2>
            <p className="mt-1.5 max-w-[70ch] text-sm leading-relaxed text-[var(--ink-soft)]">
              Voici la fiche telle qu’elle sera publiée après validation. Les adresses e-mail et les CV des chercheurs ne
              sont pas publiés. Les annonces se publient séparément, depuis la section 8. Les rubriques vides sont
              signalées ici et n’apparaîtront pas sur la fiche publique.
            </p>
            {notices.length > 0 || submitted || message ? (
              <ul className="mt-3 space-y-1.5 text-sm">
                {notices.map((notice) => (
                  <li key={notice} className="flex gap-2 font-medium text-amber-900">
                    <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                    {notice}
                  </li>
                ))}
                {submitted ? (
                  <li role="status" className="flex gap-2 font-medium text-emerald-800">
                    <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                    Fiche envoyée pour validation.
                  </li>
                ) : null}
                {message ? (
                  <li role="alert" className="rounded-md border border-red-200 bg-white px-3 py-2 text-red-800">
                    {message}
                  </li>
                ) : null}
              </ul>
            ) : null}
          </div>
          <div className="flex flex-wrap items-center gap-2 lg:justify-end">
            {separateTab ? (
              <Button variant="outline" onClick={() => {
                window.close();
                if (!window.closed) navigate(retour, { replace: true });
              }}><X /> Fermer l’aperçu</Button>
            ) : <Button asChild variant="outline"><Link to={retour}><ArrowLeft /> Retour à la fiche</Link></Button>}
            {data && data.modifiable && !submitted && user?.role === "responsable" && (
              <ConfirmAction
                title="Soumettre cette fiche pour validation ?"
                description="La fiche passe en lecture seule pendant la relecture par l’administration. Vous pourrez la rouvrir depuis votre espace pour la modifier."
                trigger={<Button disabled={!data.completude.peut_soumettre || Boolean(pending) || sending || preview.isFetching || preview.isError}><Send /> Soumettre pour validation</Button>}
                confirmLabel="Soumettre la fiche"
                onConfirm={submit}
              />
            )}
          </div>
        </div>
      </section>
      )}
      {preview.isError ? (
        <main className="page-container section-space">
          <p role="alert" className="text-[var(--ink-soft)]">{preview.error.message}</p>
          <Button className="mt-4" variant="outline" onClick={() => void preview.refetch()}>Réessayer</Button>
        </main>
      ) : data ? <CenterDetailContent center={data.data} mode="preview" /> : (
        <main className="page-container section-space"><p role="status" className="text-[var(--muted-ink)]">Chargement de l’aperçu…</p></main>
      )}
    </SiteLayout>
    </FrancaisSeulement>
  );
}
