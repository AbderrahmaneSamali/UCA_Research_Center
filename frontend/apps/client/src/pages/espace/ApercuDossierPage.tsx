import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Send, X } from "lucide-react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ConfirmAction } from "@/components/espace/dialogs";
import { getTabValue } from "@/components/espace/sections/useSectionDraft";
import { SiteLayout } from "@/components/research/SiteChrome";
import { useCentresAuth } from "@/hooks/useCentresAuth";
import { LaravelApiError } from "@/lib/api";
import { espaceApi } from "@/lib/centres-api";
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

  return (
    <SiteLayout>
      <section aria-labelledby="titre-apercu" className="border-b border-amber-200 bg-amber-50">
        <div className="mx-auto grid max-w-7xl gap-4 px-4 py-5 sm:px-6 lg:grid-cols-[1fr_auto]">
          <div>
            <h2 id="titre-apercu" className="font-heading text-xl font-semibold">Aperçu de la page publique</h2>
            <p className="mt-1 text-sm">Cet aperçu est privé. Le contenu affiché, y compris les médias ajoutés au dossier, sera visible après validation si le centre est affiché sur le site.</p>
            <p className="mt-1 text-sm">Les adresses courriel et les CV des membres restent dans le dossier de gestion. Les annonces suivent leur propre publication.</p>
            {data && !data.visible && <p className="mt-2 text-sm font-medium">Le centre est actuellement masqué sur le site.</p>}
            {data && !data.completude.peut_soumettre && <p className="mt-2 text-sm font-medium">Des informations obligatoires restent à compléter dans le dossier.</p>}
            {pending && <p className="mt-2 text-sm font-medium">Une section contient une saisie en attente. Revenez au dossier pour l’enregistrer.</p>}
            {submitted && <p role="status" className="mt-2 text-sm font-medium text-emerald-800">Fiche envoyée pour validation.</p>}
            {message && <p role="alert" className="mt-2 rounded-md bg-white p-2 text-sm text-red-800">{message}</p>}
          </div>
          <div className="flex flex-wrap items-start gap-2">
            {separateTab ? (
              <Button variant="outline" onClick={() => {
                window.close();
                if (!window.closed) navigate(retour, { replace: true });
              }}><X /> Fermer l’aperçu</Button>
            ) : <Button asChild variant="outline"><Link to={retour}><ArrowLeft /> Retour au dossier</Link></Button>}
            {data && data.modifiable && !submitted && user?.role === "responsable" && (
              <ConfirmAction
                title="Soumettre cette fiche pour validation ?"
                description="La fiche passera en lecture seule pendant la relecture. Vous pourrez la rouvrir depuis votre espace si une modification est nécessaire."
                trigger={<Button disabled={!data.completude.peut_soumettre || Boolean(pending) || sending || preview.isFetching || preview.isError}><Send /> Soumettre pour validation</Button>}
                confirmLabel="Envoyer"
                onConfirm={submit}
              />
            )}
          </div>
        </div>
      </section>
      {preview.isError ? (
        <main className="page-container section-space">
          <p role="alert">{preview.error.message}</p>
          <Button variant="outline" onClick={() => void preview.refetch()}>Réessayer</Button>
        </main>
      ) : data ? <CenterDetailContent center={data.data} /> : (
        <main className="page-container section-space"><p role="status">Chargement de l’aperçu…</p></main>
      )}
    </SiteLayout>
  );
}
