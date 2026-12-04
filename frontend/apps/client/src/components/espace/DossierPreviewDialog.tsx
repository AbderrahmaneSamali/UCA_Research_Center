import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, Send } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useCentresAuth } from "@/hooks/useCentresAuth";
import { LaravelApiError } from "@/lib/api";
import { espaceApi } from "@/lib/centres-api";
import { ConfirmAction } from "./dialogs";
import { PreviewNotice, SitePreviewDialog } from "./PreviewDialog";

/**
 * The dossier's public page, in a pop-up over the editor. The responsable
 * can send the dossier for validation from here.
 */
export function DossierPreviewDialog({
  centreId,
  slug,
  section,
  open,
  onOpenChange,
}: {
  centreId: number;
  slug: string;
  section: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { user } = useCentresAuth();
  const client = useQueryClient();
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState("");

  const preview = useQuery({
    queryKey: ["apercu-dossier-statut", user?.id, centreId],
    queryFn: ({ signal }) => espaceApi.apercu(centreId, signal),
    enabled: open,
    gcTime: 0,
    staleTime: 0,
    retry: false,
  });
  const data = open ? preview.data : undefined;

  async function submit() {
    if (!data || sending || preview.isFetching) return;
    setSending(true);
    setMessage("");
    try {
      const result = await espaceApi.soumettre(centreId, data.revision);
      client.setQueryData(["espace-centre", user?.id, centreId], { data: result.data });
      void client.invalidateQueries({ queryKey: ["espace-centres"] });
      void client.invalidateQueries({ queryKey: ["admin"] });
      toast.success(result.message ?? "Fiche envoyée pour validation.");
      onOpenChange(false);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Impossible de soumettre la fiche.");
      if (error instanceof LaravelApiError && (error.status === 409 || error.status === 422)) await preview.refetch();
    } finally {
      setSending(false);
    }
  }

  const notices = [
    data && !data.visible ? "Le centre est masqué sur le site : la fiche ne sera pas visible, même validée." : null,
    data && !data.completude.peut_soumettre ? "Des sections obligatoires restent à compléter avant l’envoi." : null,
  ].filter((notice): notice is string => Boolean(notice));

  const peutSoumettre = Boolean(data && data.modifiable && user?.role === "responsable");

  return (
    <SitePreviewDialog
      open={open}
      onOpenChange={(next) => {
        if (!next) setMessage("");
        onOpenChange(next);
      }}
      path={`/espace-centre/${centreId}/apercu`}
      address={`ucacentre.fstg-marrakech.ac.ma/centres/${slug}`}
      tabHref={`/espace-centre/${centreId}/apercu?section=${encodeURIComponent(section)}&onglet=1`}
      eyebrow="Aperçu privé · avant envoi"
      title="La fiche telle qu’elle paraîtra sur le site"
      description="Les e-mails et les CV des chercheurs ne sont pas publiés. Les rubriques vides n’apparaîtront pas sur la fiche publique."
      notices={
        notices.length > 0 || message ? (
          <>
            {notices.map((notice) => (
              <PreviewNotice key={notice} icon={<AlertTriangle aria-hidden="true" />}>
                {notice}
              </PreviewNotice>
            ))}
            {message ? <PreviewNotice tone="error">{message}</PreviewNotice> : null}
          </>
        ) : null
      }
      actions={
        peutSoumettre && data ? (
          <ConfirmAction
            title="Soumettre cette fiche pour validation ?"
            description="La fiche passe en lecture seule pendant la relecture par l’administration. Vous pourrez la rouvrir depuis votre espace pour la modifier."
            trigger={
              <Button
                disabled={!data.completude.peut_soumettre || sending || preview.isFetching || preview.isError}
              >
                <Send /> {sending ? "Envoi…" : "Soumettre pour validation"}
              </Button>
            }
            confirmLabel="Soumettre la fiche"
            onConfirm={submit}
          />
        ) : null
      }
    />
  );
}
