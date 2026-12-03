import { useEffect, useRef, useState } from "react";
import { ArrowRight, ArrowUpRight, CalendarDays, MapPin, X } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { Link, useSearchParams } from "react-router-dom";
import { SiteLayout } from "../../components/research/SiteChrome";
import { usePublicAnnonces, usePublicCentres } from "../../hooks/usePublicData";
import { RichText } from "../../components/research/RichText";
import { formatDate, publicApi, TYPES_ANNONCE, type AnnoncePublique, type TypeAnnonce } from "../../lib/centres-api";

function StoryCard({ story, onOpen }: { story: AnnoncePublique; onOpen: (story: AnnoncePublique) => void }) {
  return (
    <article className={`story-card${story.photo_url ? " story-card--featured" : ""}`}>
      {story.photo_url ? (
        <div className="story-card__media">
          <img className="story-card__image" src={story.photo_url} alt={story.photo_alt ?? ""} loading="lazy" />
        </div>
      ) : null}
      <div className="story-card__content">
        <div className="story-meta">
          <span>{story.type_label}</span>
          {story.date_evenement ? (
            <span>
              <CalendarDays size={14} aria-hidden="true" /> {formatDate(story.date_evenement)}
            </span>
          ) : null}
        </div>
        <h3>{story.titre}</h3>
        {story.resume ? <p>{story.resume}</p> : null}
        <div className="story-card__footer">
          <span>{story.centre?.acronyme ?? story.centre?.nom ?? "Tous les centres"}</span>
          <button className="text-link" type="button" onClick={() => onOpen(story)}>
            Lire <ArrowRight size={16} aria-hidden="true" />
          </button>
        </div>
      </div>
    </article>
  );
}

export default function NewsPage() {
  const [params, setParams] = useSearchParams();
  const type = (params.get("type") as TypeAnnonce | null) ?? "";
  const centre = params.get("centre") ?? "";
  const slugOuvert = params.get("annonce");
  const [page, setPage] = useState(1);
  const [cumul, setCumul] = useState<AnnoncePublique[]>([]);
  const dialogRef = useRef<HTMLDialogElement>(null);

  const { data: centresData } = usePublicCentres();
  const { data, isLoading, error } = usePublicAnnonces({ type: type || undefined, centre: centre || undefined, page, per_page: 12 });

  // Réinitialise la pagination quand un filtre change.
  useEffect(() => {
    setPage(1);
    setCumul([]);
  }, [type, centre]);

  useEffect(() => {
    if (!data) return;
    setCumul((prev) => (data.meta.current_page === 1 ? data.data : [...prev, ...data.data.filter((a) => !prev.some((p) => p.id === a.id))]));
  }, [data]);

  const { data: annonceOuverte } = useQuery({
    queryKey: ["public", "annonce", slugOuvert],
    queryFn: () => publicApi.annonce(slugOuvert as string),
    enabled: Boolean(slugOuvert),
    retry: false,
  });
  const active = slugOuvert ? (cumul.find((a) => a.slug === slugOuvert) ?? annonceOuverte?.data ?? null) : null;

  const setParam = (key: string, value: string | null) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: key === "annonce" });
  };

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (active && !dialog.open) dialog.showModal();
    if (!active && dialog.open) dialog.close();
  }, [active]);

  const closeDialog = () => {
    if (dialogRef.current?.open) dialogRef.current.close();
    setParam("annonce", null);
  };

  const total = data?.meta.total ?? 0;
  const hasMore = data ? data.meta.current_page < data.meta.last_page : false;

  return (
    <SiteLayout>
      <main id="contenu">
        <section className="page-hero page-container" aria-labelledby="news-title">
          <nav className="breadcrumbs" aria-label="Fil d’Ariane">
            <Link to="/">Accueil</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">Actualités</span>
          </nav>
          <h1 className="page-title" id="news-title">
            Actualités
          </h1>
          <p className="lead">Séminaires, conférences, appels à projets, distinctions et nouvelles des équipes de recherche.</p>
        </section>

        <section className="page-container" aria-label="Filtrer les annonces">
          <div className="toolbar">
            <div className="toolbar__row" role="group" aria-label="Filtrer par type">
              <span className="toolbar__label">Type</span>
              <button className="filter-pill" type="button" aria-pressed={!type} onClick={() => setParam("type", null)}>
                Tout
              </button>
              {(Object.keys(TYPES_ANNONCE) as TypeAnnonce[]).map((t) => (
                <button
                  className="filter-pill"
                  type="button"
                  key={t}
                  aria-pressed={type === t}
                  onClick={() => setParam("type", type === t ? null : t)}
                >
                  {TYPES_ANNONCE[t]}
                </button>
              ))}
            </div>
            <label className="select-field">
              <span className="toolbar__label">Centre</span>
              <select name="centre" value={centre} onChange={(e) => setParam("centre", e.target.value || null)}>
                <option value="">Tous les centres</option>
                {(centresData?.data ?? []).map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c.acronyme ? `${c.acronyme} — ${c.nom}` : c.nom}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </section>

        <section className="page-container listing-section" aria-labelledby="news-results">
          <div className="listing-head">
            <h2 className="sr-only" id="news-results">
              Annonces
            </h2>
            <p className="result-count" aria-live="polite">
              {isLoading && page === 1 ? "Chargement…" : `${total} ${total > 1 ? "annonces" : "annonce"}`}
            </p>
          </div>
          {error ? (
            <p className="result-count" role="alert">
              Impossible de charger les annonces : {(error as Error).message}. Rechargez la page pour réessayer.
            </p>
          ) : null}
          {cumul.length > 0 ? (
            <div className="story-grid">
              {cumul.map((story) => (
                <StoryCard key={story.id} story={story} onOpen={(s) => setParam("annonce", s.slug)} />
              ))}
            </div>
          ) : !isLoading && !error ? (
            <div className="empty-state" role="status">
              <h3>Aucune annonce dans cette sélection</h3>
              <p>Choisissez un autre type ou un autre centre.</p>
              <button className="button button--secondary" type="button" onClick={() => setParams({})}>
                Voir toutes les annonces
              </button>
            </div>
          ) : null}
          {hasMore ? (
            <div className="list-more">
              <button className="button button--secondary" type="button" onClick={() => setPage((p) => p + 1)}>
                Afficher plus d’annonces
              </button>
            </div>
          ) : null}
        </section>

        <dialog
          className="story-dialog"
          ref={dialogRef}
          aria-labelledby="story-dialog-title"
          onClose={() => slugOuvert && setParam("annonce", null)}
          onClick={(event) => {
            if (event.target === event.currentTarget) closeDialog();
          }}
        >
          {active ? (
            <article className="story-dialog__article">
              <div className="story-dialog__top">
                <div className="story-meta">
                  <span>{active.type_label}</span>
                  <span>Publiée le {formatDate(active.publie_at)}</span>
                </div>
                <button className="icon-button icon-button--close" type="button" aria-label="Fermer" onClick={closeDialog}>
                  <X size={19} aria-hidden="true" />
                </button>
              </div>
              {active.photo_url ? <img className="story-dialog__photo" src={active.photo_url} alt={active.photo_alt ?? ""} /> : null}
              <h2 id="story-dialog-title">{active.titre}</h2>
              {active.date_evenement || active.lieu ? (
                <p className="story-dialog__facts">
                  {active.date_evenement ? (
                    <span>
                      <CalendarDays size={14} aria-hidden="true" /> {formatDate(active.date_evenement)}
                    </span>
                  ) : null}
                  {active.lieu ? (
                    <span>
                      <MapPin size={14} aria-hidden="true" /> {active.lieu}
                    </span>
                  ) : null}
                </p>
              ) : null}
              {active.resume ? <p className="story-dialog__summary">{active.resume}</p> : null}
              {active.description && active.description.trim() ? (
                <div className="story-dialog__body">
                  <RichText text={active.description} />
                </div>
              ) : null}
              {active.lien_externe || active.centre ? (
                <div className="story-dialog__links">
                  {active.lien_externe ? (
                    <a className="text-link" href={active.lien_externe} target="_blank" rel="noopener noreferrer">
                      En savoir plus <ArrowUpRight size={16} aria-hidden="true" />
                      <span className="sr-only"> (nouvel onglet)</span>
                    </a>
                  ) : null}
                  {active.centre ? (
                    <Link className="text-link" to={`/centres/${active.centre.slug}`} onClick={closeDialog}>
                      Découvrir le centre {active.centre.acronyme ?? active.centre.nom} <ArrowRight size={16} aria-hidden="true" />
                    </Link>
                  ) : null}
                </div>
              ) : null}
            </article>
          ) : null}
        </dialog>
      </main>
    </SiteLayout>
  );
}
