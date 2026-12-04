import { useState } from "react";
import { MailPlus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { FormDialog } from "@/components/espace/dialogs";
import { notifyError } from "@/components/espace/form";
import { nomCourt } from "@/components/research/format";
import { adminApi, type CurrentUser } from "@/lib/centres-api";

/**
 * Sends their sign-in details to several accounts at once. Only active
 * accounts that have no password yet are listed: each person receives one
 * e-mail with their address and a generated password.
 */
export function EnvoiIdentifiantsDialog({
  comptes,
  open,
  onOpenChange,
  onSent,
}: {
  /** Accounts still without a password. */
  comptes: CurrentUser[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSent: () => Promise<unknown> | void;
}) {
  const [choisis, setChoisis] = useState<number[]>(() => (open ? comptes.map((c) => c.id) : []));
  const [busy, setBusy] = useState(false);
  const [echecs, setEchecs] = useState<string[]>([]);

  // Everyone is ticked each time the dialog opens.
  const [ouvert, setOuvert] = useState(open);
  if (ouvert !== open) {
    setOuvert(open);
    if (open) {
      setChoisis(comptes.map((c) => c.id));
      setEchecs([]);
    }
  }

  const tous = comptes.length > 0 && choisis.length === comptes.length;
  const basculer = (id: number, coche: boolean) =>
    setChoisis((liste) => (coche ? [...liste, id] : liste.filter((x) => x !== id)));

  const envoyer = async () => {
    if (choisis.length === 0 || busy) return;
    setBusy(true);
    setEchecs([]);
    try {
      const res = await adminApi.envoyerAccesGroupe(choisis);
      await onSent();
      if (res.echecs.length > 0) {
        setEchecs(res.echecs);
        toast.warning(res.message);
      } else {
        toast.success(res.message);
        onOpenChange(false);
      }
    } catch (error) {
      notifyError(error);
      await onSent();
    } finally {
      setBusy(false);
    }
  };

  return (
    <FormDialog
      open={open}
      onOpenChange={(o) => !busy && onOpenChange(o)}
      title="Envoyer les identifiants"
      description="Chaque personne cochée reçoit un e-mail avec son adresse de connexion et un mot de passe généré pour elle. Elle pourra le changer depuis « Mon compte »."
      wide
    >
      {comptes.length === 0 ? (
        <p className="text-sm text-muted-foreground">Tous les comptes actifs ont déjà reçu leurs identifiants.</p>
      ) : (
        <div className="space-y-3">
          <label className="flex items-center gap-2 text-sm font-medium">
            <input
              type="checkbox"
              checked={tous}
              ref={(el) => {
                if (el) el.indeterminate = choisis.length > 0 && !tous;
              }}
              onChange={(e) => setChoisis(e.target.checked ? comptes.map((c) => c.id) : [])}
            />
            Tout sélectionner ({choisis.length} sur {comptes.length})
          </label>
          <ul className="max-h-[50vh] divide-y divide-[var(--soft-line)] overflow-y-auto rounded-md border border-input bg-white">
            {comptes.map((c) => (
              <li key={c.id}>
                <label className="flex cursor-pointer items-start gap-3 px-3 py-2.5 text-sm hover:bg-muted/60">
                  <input
                    type="checkbox"
                    className="mt-1"
                    checked={choisis.includes(c.id)}
                    onChange={(e) => basculer(c.id, e.target.checked)}
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium text-[var(--ink)]">{c.name}</span>
                    <span className="block text-xs text-muted-foreground">
                      {c.email}
                      {c.centres.length > 0 ? ` · ${c.centres.map((x) => nomCourt(x)).join(", ")}` : " · aucun centre"}
                    </span>
                    {echecs.includes(c.email) ? (
                      <span className="block text-xs font-medium text-red-700">L’e-mail n’est pas parti : réessayez.</span>
                    ) : null}
                  </span>
                </label>
              </li>
            ))}
          </ul>
        </div>
      )}
      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="outline" disabled={busy} onClick={() => onOpenChange(false)}>
          Annuler
        </Button>
        <Button type="button" disabled={busy || choisis.length === 0} onClick={envoyer}>
          <MailPlus />
          {busy
            ? "Envoi en cours…"
            : choisis.length === 1
              ? "Envoyer à 1 personne"
              : `Envoyer à ${choisis.length} personnes`}
        </Button>
      </div>
    </FormDialog>
  );
}
