import { useCallback, useEffect, useRef } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, CheckCircle2, Circle, ExternalLink, Eye, Lock, MessageSquare, Unlock } from "lucide-react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ConfirmAction } from "@/components/espace/dialogs";
import { EspaceLayout, PageTitle } from "@/components/espace/EspaceLayout";
import { notifyError, StatutBadge } from "@/components/espace/form";
import { AnnoncesSection } from "@/components/espace/sections/AnnoncesSection";
import { AxesSection } from "@/components/espace/sections/AxesSection";
import { CompetencesSection } from "@/components/espace/sections/CompetencesSection";
import { DoctorantsSection } from "@/components/espace/sections/DoctorantsSection";
import { IdentiteSection } from "@/components/espace/sections/IdentiteSection";
import { MembresSection } from "@/components/espace/sections/MembresSection";
import { PartenariatsSection } from "@/components/espace/sections/PartenariatsSection";
import { PresentationSection } from "@/components/espace/sections/PresentationSection";
import { ProjetSection } from "@/components/espace/sections/ProjetSection";
import { RapportSection } from "@/components/espace/sections/RapportSection";
import { getTabValue } from "@/components/espace/sections/useSectionDraft";
import { useCentresAuth } from "@/hooks/useCentresAuth";
import { espaceApi, formatDate, STATUTS_CENTRE, type CentreEdition } from "@/lib/centres-api";
import { cn } from "@/lib/utils";

const SECTIONS = [
  { id: "general", label: "Informations générales", completude: null },
  { id: "presentation", label: "1. Présentation", completude: "presentation", obligatoire: true },
  { id: "projet", label: "2. Projet fédérateur", completude: "projet_federateur", obligatoire: true },
  { id: "axes", label: "3. Axes de recherche", completude: "axes", obligatoire: true },
  { id: "membres", label: "4. Chercheurs", completude: "membres" },
  { id: "doctorants", label: "5. Doctorants", completude: "doctorants", obligatoire: true },
  { id: "competences", label: "6. Compétences", completude: "competences", obligatoire: true },
  { id: "partenariats", label: "7. Partenariats", completude: "partenariats" },
  { id: "annonces", label: "8. Annonces", completude: null },
  { id: "rapport", label: "9. Production scientifique", completude: "rapport" },
] as const;

type SectionId = (typeof SECTIONS)[number]["id"];

const PRESENTATION_FIELDS = {
  presentation_breve: "Présentation brève",
  domaine_scientifique: "Domaine scientifique",
  ambition_scientifique: "Ambition scientifique",
  valeur_ajoutee: "Valeur ajoutée",
  contribution_universite_territoire: "Contribution à l’Université et au territoire",
};

const OTHER_REQUIREMENTS = [
  { section: "projet", field: "projet_federateur", label: "Rédiger le projet fédérateur" },
  { section: "axes", field: "ajouter-axe", label: "Ajouter un axe de recherche" },
  { section: "doctorants", field: "ajouter-doctorant", label: "Ajouter un doctorant" },
  { section: "competences", field: "domaines_expertise", label: "Renseigner au moins une compétence" },
] as const;

export default function CentreEditorPage() {
  const { id } = useParams();
  return <CentreEditor key={id} />;
}

function CentreEditor() {
  const { id } = useParams();
  const centreId = Number(id);
  const { user } = useCentresAuth();
  const isAdmin = user?.role === "admin";
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const preference = `uca:section:${user?.id}:${centreId}`;
  const draftPrefix = `uca:dossier:${user?.id}:${centreId}:`;
  let sectionPref: string | null = null;
  try { sectionPref = localStorage.getItem(preference); } catch { /* Storage may be unavailable. */ }
  const requested = params.get("section") ?? sectionPref;
  const section = SECTIONS.find((item) => item.id === requested)?.id ?? "general";
  const field = params.get("champ");
  const activeDraft = useRef<(() => Promise<boolean>) | null>(null);
  const openingPreview = useRef(false);
  const sectionPanel = useRef<HTMLDivElement>(null);
  const registerDraft = useCallback((callback: () => Promise<boolean>) => {
    activeDraft.current = callback;
    return () => { if (activeDraft.current === callback) activeDraft.current = null; };
  }, []);

  const key = ["espace-centre", user?.id, centreId];
  const { data, isLoading, error } = useQuery({
    queryKey: key,
    queryFn: () => espaceApi.centre(centreId),
    enabled: Number.isFinite(centreId),
    refetchOnWindowFocus: true,
  });
  const centre = data?.data;
  const centreCharge = centre?.id;

  useEffect(() => {
    if (centreCharge === undefined) return;
    try { localStorage.setItem(preference, section); } catch { /* Storage may be unavailable. */ }
    if (field) {
      const target = document.getElementById(field);
      if (target && sectionPanel.current?.contains(target)) target.focus();
    }
  }, [centreCharge, section, field, preference]);

  const beforeLeave = async () => {
    const ok = activeDraft.current ? await activeDraft.current() : true;
    if (!ok) toast.error("Enregistrez la section en cours ou résolvez le problème signalé avant de continuer.");
    return ok;
  };

  const goTo = async (next: SectionId, target?: string) => {
    if (next !== section && !(await beforeLeave())) return;
    const nextParams = new URLSearchParams({ section: next });
    if (target) nextParams.set("champ", target);
    setParams(nextParams, { replace: true });
    if (next === section && target) {
      const control = document.getElementById(target);
      if (control && sectionPanel.current?.contains(control)) control.focus();
    }
  };

  const preview = async () => {
    if (openingPreview.current) return;
    // Open during the click so the browser keeps the tab while saving finishes.
    const tab = window.open("about:blank", "_blank");
    if (!tab) {
      toast.error("Autorisez l’ouverture d’un nouvel onglet pour afficher l’aperçu.");
      return;
    }

    openingPreview.current = true;
    try {
      tab.opener = null;
      tab.document.title = "Préparation de l’aperçu";
      if (tab.document.body) tab.document.body.textContent = "Enregistrement de la fiche…";

      if (!(await beforeLeave())) {
        tab.close();
        return;
      }
      const pending = SECTIONS.find(({ id }) => getTabValue(draftPrefix + id));
      if (pending) {
        tab.close();
        toast.error(`Enregistrez la section « ${pending.label} » avant d’ouvrir l’aperçu.`);
        return;
      }
      if (tab.closed) return;

      // The blank tab may have inherited a copy of the pre-save draft.
      for (const { id } of SECTIONS) tab.sessionStorage.removeItem(draftPrefix + id);
      const url = new URL(`/espace-centre/${centreId}/apercu`, window.location.origin);
      url.search = new URLSearchParams({ section, onglet: "1" }).toString();
      tab.location.replace(url.href);
    } catch (error) {
      tab.close();
      notifyError(error);
    } finally {
      openingPreview.current = false;
    }
  };

  const onSaved = (fresh: CentreEdition, message?: string) => {
    queryClient.setQueryData(key, { data: fresh });
    void queryClient.invalidateQueries({ queryKey: ["espace-centres"] });
    void queryClient.invalidateQueries({ queryKey: ["admin"] });
    if (message) toast.success(message);
  };

  const action = async (fn: () => Promise<{ message?: string; data: CentreEdition }>) => {
    try {
      const res = await fn();
      onSaved(res.data, res.message);
    } catch (e) {
      notifyError(e);
    }
  };

  if (isLoading) {
    return (
      <EspaceLayout>
        <p className="text-sm text-muted-foreground">Chargement de la fiche…</p>
      </EspaceLayout>
    );
  }

  if (error || !centre) {
    return (
      <EspaceLayout>
        <p className="text-sm text-red-700">{(error as Error)?.message ?? "Fiche introuvable."}</p>
      </EspaceLayout>
    );
  }

  // L'admin peut toujours modifier ; le responsable seulement en brouillon / en révision.
  const editable = isAdmin || centre.modifiable;
  // With a single centre, "Mes centres" would only lead back to this page.
  const plusieursCentres = (user?.centres.length ?? 0) > 1;
  const props = { centre, editable, onSaved, draftPrefix, registerDraft };
  const dernierCommentaire = centre.commentaires.find((c) => c.statut === "en_revision" && c.commentaire);

  return (
    <EspaceLayout beforeLeave={beforeLeave}>
      {isAdmin || plusieursCentres ? (
      <div className="mb-4">
        <Link
          to={isAdmin ? `/admin/centres/${centre.id}` : "/espace-centre"}
          onClick={async (event) => {
            if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
            event.preventDefault();
            if (await beforeLeave()) navigate(isAdmin ? `/admin/centres/${centre.id}` : "/espace-centre");
          }}
          className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" /> {isAdmin ? "Retour à la validation" : "Mes centres"}
        </Link>
      </div>
      ) : null}

      <PageTitle
        title={
          <>
            {centre.acronyme ? <span className="mr-2 text-[var(--clay)]">{centre.acronyme}</span> : null}
            {centre.nom}
          </>
        }
        subtitle={
          <span className="flex flex-wrap items-center gap-2">
            <StatutBadge statut={centre.statut} />
            {centre.est_publie ? (
              <span>
                En ligne depuis le {formatDate(centre.publie_at)} ·{" "}
                <Link to={`/centres/${centre.slug}`} target="_blank" className="inline-flex items-center gap-1 underline-offset-4 hover:underline">
                  Voir la fiche publique <ExternalLink className="size-3" />
                  <span className="sr-only">(nouvel onglet)</span>
                </Link>
              </span>
            ) : (
              <span>Pas encore publiée sur le site</span>
            )}
          </span>
        }
        actions={
          !isAdmin ? (
            centre.modifiable ? (
              <Button onClick={() => void preview()}><Eye /> Aperçu avant envoi <ExternalLink aria-hidden="true" /><span className="sr-only">(nouvel onglet)</span></Button>
            ) : (
              <ConfirmAction
                title="Rouvrir la fiche pour modification ?"
                description={
                  centre.statut === "soumis"
                    ? "La demande de validation sera annulée. Soumettez de nouveau la fiche une fois vos modifications terminées."
                    : "La version publiée reste en ligne. Vos modifications seront visibles après une nouvelle validation."
                }
                confirmLabel="Modifier ma fiche"
                onConfirm={() => action(() => espaceApi.reouvrir(centre.id))}
                trigger={
                  <Button variant="outline">
                    <Unlock /> Modifier ma fiche
                  </Button>
                }
              />
            )
          ) : (
            <>
              <Button variant="outline" onClick={() => void preview()}><Eye /> Aperçu <ExternalLink aria-hidden="true" /><span className="sr-only">(nouvel onglet)</span></Button>
              <Button variant="outline" onClick={async () => {
                if (await beforeLeave()) navigate(`/admin/centres/${centre.id}`);
              }}>Décision de validation</Button>
            </>
          )
        }
      />

      {!editable ? (
        <div className="mb-5 flex gap-3 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <Lock className="mt-0.5 size-4 shrink-0" />
          <p>
            {centre.statut === "soumis"
              ? "L’administration relit la fiche : elle est en lecture seule jusqu’à sa décision. Les annonces (section 8) restent modifiables."
              : "La fiche est validée et publiée. Pour la mettre à jour, cliquez sur « Modifier ma fiche », puis soumettez-la de nouveau."}
          </p>
        </div>
      ) : null}

      {dernierCommentaire && centre.statut === "en_revision" ? (
        <div className="mb-5 flex gap-3 rounded-lg border border-orange-200 bg-orange-50 p-4 text-sm text-orange-950">
          <MessageSquare className="mt-0.5 size-4 shrink-0" />
          <div>
            <p className="font-medium">
              Modifications demandées par {dernierCommentaire.auteur ?? "l’administration"} le {formatDate(dernierCommentaire.date)}
            </p>
            <p className="mt-1 whitespace-pre-wrap">{dernierCommentaire.commentaire}</p>
          </div>
        </div>
      ) : null}

      {editable ? (
        <section aria-labelledby="dossier-checklist" className="mb-5 rounded-lg border border-[var(--line)] bg-[var(--surface)] p-4 text-sm">
          <h2 id="dossier-checklist" className="font-semibold text-[var(--ink)]">À compléter avant l’envoi</h2>
          {centre.completude.peut_soumettre ? (
            <p className="mt-1 text-emerald-800">Toutes les sections obligatoires sont complètes. Vous pouvez ouvrir l’aperçu et soumettre la fiche.</p>
          ) : (
            <ul className="mt-2 grid gap-x-6 gap-y-1.5 sm:grid-cols-2">
              {centre.completude.champs_presentation_manquants.map((id) => (
                <li key={id}><button type="button" onClick={() => void goTo("presentation", id)} className="text-left text-[var(--deep-clay)] underline underline-offset-4">{PRESENTATION_FIELDS[id]}</button></li>
              ))}
              {OTHER_REQUIREMENTS.filter(({ field, section }) =>
                centre.completude.obligatoires_manquantes.includes(section === "projet" ? field : section),
              ).map(({ section, field, label }) => (
                <li key={section}><button type="button" onClick={() => void goTo(section, field)} className="text-left text-[var(--deep-clay)] underline underline-offset-4">{label}</button></li>
              ))}
            </ul>
          )}
        </section>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[240px_1fr]">
        <nav aria-label="Sections de la fiche" className="lg:sticky lg:top-24 lg:self-start">
          <ul className="flex gap-1 overflow-x-auto pb-2 lg:flex-col lg:overflow-visible lg:pb-0">
            {SECTIONS.map((s) => {
              const fait = s.completude ? centre.completude.sections[s.completude] : null;
              return (
                <li key={s.id}>
                  <button
                    type="button"
                    onClick={() => void goTo(s.id)}
                    aria-current={section === s.id ? "step" : undefined}
                    className={cn(
                      "flex w-full items-center gap-2 whitespace-nowrap rounded-md px-3 py-2 text-left text-sm transition",
                      section === s.id ? "bg-[var(--surface)] font-medium text-[var(--ink)] shadow-xs ring-1 ring-[var(--line)]" : "text-muted-foreground hover:bg-white/60",
                    )}
                  >
                    {fait === null ? (
                      <span className="size-4" />
                    ) : fait ? (
                      <CheckCircle2 className="size-4 text-emerald-600" />
                    ) : (
                      <Circle className={cn("size-4", "obligatoire" in s && s.obligatoire ? "text-amber-500" : "text-stone-300")} />
                    )}
                    {s.label}
                  </button>
                </li>
              );
            })}
          </ul>
          <p className="mt-3 hidden text-xs text-muted-foreground lg:block">
            <CheckCircle2 className="mr-1 inline size-3 text-emerald-600" /> complète ·{" "}
            <Circle className="mx-1 inline size-3 text-amber-500" /> obligatoire
          </p>
        </nav>

        <div className="min-w-0" ref={sectionPanel}>
          {section === "general" && <IdentiteSection {...props} />}
          {section === "presentation" && <PresentationSection {...props} />}
          {section === "projet" && <ProjetSection {...props} />}
          {section === "axes" && <AxesSection {...props} />}
          {section === "membres" && <MembresSection {...props} />}
          {section === "doctorants" && <DoctorantsSection {...props} />}
          {section === "competences" && <CompetencesSection {...props} />}
          {section === "partenariats" && <PartenariatsSection {...props} />}
          {section === "annonces" && <AnnoncesSection centre={centre} />}
          {section === "rapport" && <RapportSection {...props} />}

          {centre.commentaires.length > 0 ? (
            <details className="mt-6 rounded-xl border border-[var(--line)] bg-[var(--surface)] p-5 text-sm">
              <summary className="cursor-pointer font-medium text-[var(--ink)]">Historique de la fiche</summary>
              <ol className="mt-3 space-y-2">
                {centre.commentaires.map((c) => (
                  <li key={c.id} className="border-l-2 border-[var(--line)] pl-3">
                    <span className="text-xs text-muted-foreground">
                      {formatDate(c.date, true)} · {c.auteur ?? "—"} · {STATUTS_CENTRE[c.statut]}
                    </span>
                    {c.commentaire ? <p className="whitespace-pre-wrap">{c.commentaire}</p> : null}
                  </li>
                ))}
              </ol>
            </details>
          ) : null}
        </div>
      </div>
    </EspaceLayout>
  );
}
