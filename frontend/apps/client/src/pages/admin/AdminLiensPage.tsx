import { useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowDown, ArrowUp, Copy, ExternalLink, Pencil, Plus, RotateCcw, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ConfirmAction, FormDialog } from "@/components/espace/dialogs";
import { EspaceLayout, PageTitle } from "@/components/espace/EspaceLayout";
import { EmptyState, Field, inputClass, notifyError, useFieldErrors } from "@/components/espace/form";
import { adminApi, type Lien, type LiensReponse } from "@/lib/centres-api";
import { cn } from "@/lib/utils";

type LienForm = { rubrique: string; libelle: string; url: string; description: string };
const vide: LienForm = { rubrique: "", libelle: "", url: "", description: "" };
const cle = ["admin", "liens"];

/** The full address to share: a portal page gets this site's origin. */
function adresseComplete(lien: Lien) {
  return lien.interne ? `${window.location.origin}${lien.url}` : lien.url;
}

async function copier(texte: string) {
  try {
    await navigator.clipboard.writeText(texte);
  } catch {
    // No clipboard API outside a secure context: fall back to a hidden field.
    const champ = document.createElement("textarea");
    champ.value = texte;
    champ.setAttribute("readonly", "");
    champ.style.position = "fixed";
    champ.style.opacity = "0";
    document.body.appendChild(champ);
    champ.select();
    const ok = document.execCommand("copy");
    champ.remove();
    if (!ok) throw new Error("copie impossible");
  }
}

/** Links to the portal's pages (sign-in, public site, administration…) and to other sites. */
export default function AdminLiensPage() {
  const queryClient = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: cle, queryFn: () => adminApi.liens() });
  const [q, setQ] = useState("");
  const [editing, setEditing] = useState<Lien | "new" | null>(null);
  const [form, setForm] = useState<LienForm>(vide);
  const [busy, setBusy] = useState(false);
  const { errors, handle, clear } = useFieldErrors();

  const liens = data?.data ?? [];
  const recherche = q.trim().toLocaleLowerCase("fr");
  const parRubrique = new Map<string, Lien[]>();
  for (const lien of liens) {
    const texte = `${lien.rubrique} ${lien.libelle} ${lien.url} ${lien.description ?? ""}`.toLocaleLowerCase("fr");
    if (recherche && !texte.includes(recherche)) continue;
    parRubrique.set(lien.rubrique, [...(parRubrique.get(lien.rubrique) ?? []), lien]);
  }
  const groupes = [...parRubrique.entries()];

  // Every mutation answers with the whole list, so the page updates without another request.
  const appliquer = (res: LiensReponse & { message: string }) => {
    queryClient.setQueryData<LiensReponse>(cle, { data: res.data, rubriques: res.rubriques, principaux_manquants: res.principaux_manquants });
    toast.success(res.message);
  };

  const run = async (fn: () => Promise<LiensReponse & { message: string }>) => {
    try {
      appliquer(await fn());
    } catch (error) {
      notifyError(error);
    }
  };

  const ouvrir = (lien: Lien | "new", rubrique = "") => {
    clear();
    setEditing(lien);
    setForm(
      lien === "new"
        ? { ...vide, rubrique }
        : { rubrique: lien.rubrique, libelle: lien.libelle, url: lien.url, description: lien.description ?? "" },
    );
  };

  const save = async (event: FormEvent) => {
    event.preventDefault();
    if (!editing) return;
    clear();
    setBusy(true);
    const payload = { ...form, description: form.description.trim() || null };
    try {
      appliquer(editing === "new" ? await adminApi.creerLien(payload) : await adminApi.modifierLien(editing.id, payload));
      setEditing(null);
    } catch (error) {
      handle(error);
    } finally {
      setBusy(false);
    }
  };

  const copierLien = async (lien: Lien) => {
    try {
      await copier(adresseComplete(lien));
      toast.success(`Adresse de « ${lien.libelle} » copiée.`);
    } catch {
      toast.error("La copie a échoué. Sélectionnez l’adresse et copiez-la à la main.");
    }
  };

  const manquants = data?.principaux_manquants ?? 0;

  return (
    <EspaceLayout>
      <PageTitle
        title="Liens"
        subtitle="Les adresses des pages du portail, à ouvrir ou à partager, et tout autre lien utile à l’administration."
        actions={
          <>
            {manquants > 0 ? (
              <Button variant="outline" onClick={() => run(() => adminApi.retablirLiens())}>
                <RotateCcw /> Rétablir les liens principaux ({manquants})
              </Button>
            ) : null}
            <Button onClick={() => ouvrir("new")}>
              <Plus /> Ajouter un lien
            </Button>
          </>
        }
      />

      <label className="relative mb-5 block w-full max-w-xs">
        <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <input
          className={cn(inputClass, "pl-9")}
          type="search"
          aria-label="Rechercher un lien"
          placeholder="Libellé, adresse…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </label>

      {isLoading ? (
        <p className="text-sm text-muted-foreground">Chargement des liens…</p>
      ) : groupes.length === 0 ? (
        <EmptyState>{recherche ? "Aucun lien ne correspond à cette recherche." : "Aucun lien. Ajoutez-en un, ou rétablissez les liens principaux."}</EmptyState>
      ) : (
        <div className="space-y-6">
          {groupes.map(([rubrique, items]) => {
            // Moving works within the whole section, even while a search hides some of it.
            const section = liens.filter((l) => l.rubrique === rubrique);
            return (
              <section key={rubrique} aria-labelledby={`rubrique-${rubrique}`} className="overflow-hidden rounded-xl border border-[var(--line)] bg-[var(--surface)]">
                <header className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--line)] bg-[var(--paper)] px-4 py-3 sm:px-5">
                  <h2 id={`rubrique-${rubrique}`} className="font-heading text-lg font-medium text-[var(--ink)]">
                    {rubrique} <span className="text-sm font-normal text-muted-foreground">· {section.length}</span>
                  </h2>
                  <Button size="sm" variant="ghost" onClick={() => ouvrir("new", rubrique)}>
                    <Plus /> Ajouter ici
                  </Button>
                </header>
                <ul>
                  {items.map((lien) => {
                    const rang = section.findIndex((l) => l.id === lien.id);
                    const adresse = adresseComplete(lien);
                    return (
                      <li key={lien.id} className="flex flex-wrap items-start gap-x-4 gap-y-2 border-t border-[var(--soft-line)] px-4 py-3 first:border-t-0 sm:px-5">
                        <div className="min-w-0 flex-1 basis-64">
                          <p className="flex flex-wrap items-center gap-2">
                            <a
                              href={adresse}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="font-medium text-[var(--ink)] underline-offset-4 hover:text-[var(--deep-clay)] hover:underline"
                            >
                              {lien.libelle}
                              <span className="sr-only"> (nouvel onglet)</span>
                            </a>
                            {lien.principal ? (
                              <span className="rounded-full bg-[var(--secondary)] px-2 py-0.5 text-[0.6875rem] text-muted-foreground">Page principale</span>
                            ) : null}
                            {!lien.interne ? (
                              <span className="rounded-full bg-stone-100 px-2 py-0.5 text-[0.6875rem] text-stone-600">Site externe</span>
                            ) : null}
                          </p>
                          {lien.description ? <p className="mt-0.5 text-sm text-muted-foreground">{lien.description}</p> : null}
                          <p className="mt-1 break-all font-mono text-xs text-[var(--deep-clay)]">{adresse}</p>
                        </div>
                        <div className="flex shrink-0 items-center gap-0.5">
                          <Button size="sm" variant="ghost" onClick={() => copierLien(lien)} aria-label={`Copier l’adresse de ${lien.libelle}`}>
                            <Copy /> <span className="hidden sm:inline">Copier</span>
                          </Button>
                          <Button asChild size="icon-sm" variant="ghost">
                            <a href={adresse} target="_blank" rel="noopener noreferrer" aria-label={`Ouvrir ${lien.libelle} dans un nouvel onglet`}>
                              <ExternalLink />
                            </a>
                          </Button>
                          <Button
                            size="icon-sm"
                            variant="ghost"
                            disabled={rang <= 0}
                            aria-label={`Monter ${lien.libelle}`}
                            onClick={() => run(() => adminApi.deplacerLien(lien.id, "haut"))}
                          >
                            <ArrowUp />
                          </Button>
                          <Button
                            size="icon-sm"
                            variant="ghost"
                            disabled={rang === section.length - 1}
                            aria-label={`Descendre ${lien.libelle}`}
                            onClick={() => run(() => adminApi.deplacerLien(lien.id, "bas"))}
                          >
                            <ArrowDown />
                          </Button>
                          <Button size="icon-sm" variant="ghost" aria-label={`Modifier ${lien.libelle}`} onClick={() => ouvrir(lien)}>
                            <Pencil />
                          </Button>
                          <ConfirmAction
                            title={`Supprimer le lien « ${lien.libelle} » ?`}
                            description={
                              lien.principal
                                ? "La page elle-même reste en ligne ; seul ce raccourci disparaît. Vous pourrez le rétablir avec « Rétablir les liens principaux »."
                                : "La page elle-même n’est pas touchée ; seul ce raccourci disparaît."
                            }
                            confirmLabel="Supprimer le lien"
                            destructive
                            onConfirm={() => run(() => adminApi.supprimerLien(lien.id))}
                            trigger={
                              <Button size="icon-sm" variant="ghost" aria-label={`Supprimer ${lien.libelle}`} className="text-red-700">
                                <Trash2 />
                              </Button>
                            }
                          />
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </section>
            );
          })}
        </div>
      )}

      <FormDialog
        open={editing !== null}
        onOpenChange={(o) => !o && setEditing(null)}
        title={editing === "new" ? "Ajouter un lien" : "Modifier le lien"}
      >
        <form className="space-y-4" onSubmit={save}>
          <Field label="Rubrique" required hint="Choisissez une rubrique existante ou saisissez-en une nouvelle." error={errors.rubrique}>
            <input
              className={inputClass}
              required
              maxLength={60}
              list="rubriques-liens"
              value={form.rubrique}
              onChange={(e) => setForm({ ...form, rubrique: e.target.value })}
            />
            <datalist id="rubriques-liens">
              {(data?.rubriques ?? []).map((r) => (
                <option key={r} value={r} />
              ))}
            </datalist>
          </Field>
          <Field label="Libellé" required error={errors.libelle}>
            <input
              className={inputClass}
              required
              maxLength={120}
              placeholder="Connexion"
              value={form.libelle}
              onChange={(e) => setForm({ ...form, libelle: e.target.value })}
            />
          </Field>
          <Field
            label="Adresse"
            required
            hint="Une page du portail, commençant par « / » (par exemple /connexion), ou l’adresse complète d’un autre site (https://…)."
            error={errors.url}
          >
            <input
              className={cn(inputClass, "font-mono")}
              required
              maxLength={2048}
              placeholder="/connexion"
              spellCheck={false}
              value={form.url}
              onChange={(e) => setForm({ ...form, url: e.target.value })}
            />
          </Field>
          <Field label="Description" error={errors.description}>
            <input
              className={inputClass}
              maxLength={255}
              placeholder="À quoi sert cette page"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setEditing(null)}>
              Annuler
            </Button>
            <Button type="submit" disabled={busy}>
              {busy ? "Enregistrement…" : editing === "new" ? "Ajouter le lien" : "Enregistrer"}
            </Button>
          </div>
        </form>
      </FormDialog>
    </EspaceLayout>
  );
}
