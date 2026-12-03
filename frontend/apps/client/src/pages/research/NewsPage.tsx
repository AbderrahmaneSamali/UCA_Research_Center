import { useEffect, useRef, useState } from "react";
import { ArrowRight, ArrowUpRight, CalendarDays, MapPin, X } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { Link, useSearchParams } from "react-router-dom";
import { SectionHeading } from "../../components/research/ResearchBlocks";
import { SiteLayout } from "../../components/research/SiteChrome";
import { usePublicAnnonces, usePublicCentres } from "../../hooks/usePublicData";
import { RichText } from "../../components/research/RichText";
import { formatDate, publicApi, TYPES_ANNONCE, type AnnoncePublique, type TypeAnnonce } from "../../lib/centres-api";

function StoryCard({ story, onOpen }: { story: AnnoncePublique; onOpen: (story: AnnoncePublique) => void }) {
  return (
    <article className={`story-card${story.photo_url ? " story-card--featured" : ""}`}>
      {story.photo_url ? (
        <button className="story-card__image-button" type="button" onClick={() => onOpen(story)} aria-label={`Lire : ${story.titre}`}>
          <img className="story-card__image" src={story.photo_url} alt={story.photo_alt ?? ""} loading="lazy" />
        </button>
      ) : null}
      <div className="story-card__content">
        <div className="story-meta">
          <span>{story.type_label}</span>
          {story.date_evenement ? (
            <span>
              <CalendarDays size={13} aria-hidden="true" /> {formatDate(story.date_evenement)}
            </span>
          ) : null}
        </div>
        <h3>{story.titre}</h3>
        {story.resume ? <p>{story.resume}</p> : null}
        <div className="story-card__footer">
          <span>{story.centre?.acronyme ?? story.centre?.nom ?? "Recherche"}</span>
          <button className="text-link text-link--button" type="button" onClick={() => onOpen(story)}>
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
      <main className="page-enter">
        <section className="interior-hero interior-hero--journal page-container">
          <nav className="breadcrumbs" aria-label="Fil d’Ariane">
            <Link to="/">Accueil</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">Actualités</span>
          </nav>
          <div className="interior-hero__body">
            <div>
              <span className="eyebrow eyebrow--with-rule">Actualités des centres</span>
              <h1>
                Des idées à<br />
                <em>faire circuler.</em>
              </h1>
            </div>
            <p>Séminaires, conférences, appels à projets, distinctions et nouvelles des équipes de recherche.</p>
          </div>
        </section>

        <section className="news-section section-space page-container" aria-labelledby="news-title">
          <div className="news-section__top">
            <SectionHeading eyebrow="Lire, participer, candidater" title="Toutes les annonces." id="news-title" />
            <div className="news-filter" role="group" aria-label="Filtrer par type">
              <button className={`filter-pill${!type ? " is-active" : ""}`} type="button" aria-pressed={!type} onClick={() => setParam("type", null)}>
                Tout
              </button>
              {(Object.keys(TYPES_ANNONCE) as TypeAnnonce[]).map((t) => (
                <button
                  className={`filter-pill${type === t ? " is-active" : ""}`}
                  type="button"
                  key={t}
                  aria-pressed={type === t}
                  onClick={() => setParam("type", t)}
                >
                  {TYPES_ANNONCE[t]}
                </button>
              ))}
            </div>
          </div>
          <div className="news-centre-filter">
            <label>
              <span className="eyebrow">Centre</span>
              <select value={centre} onChange={(e) => setParam("centre", e.target.value || null)}>
                <option value="">Tous les centres</option>
                {(centresData?.data ?? []).map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c.acronyme ? `${c.acronyme} — ${c.nom}` : c.nom}
                  </option>
                ))}
              </select>
            </label>
            <p className="result-count" aria-live="polite">
              {isLoading && page === 1 ? "Chargement…" : `${total} annonce${total > 1 ? "s" : ""}`}
            </p>
          </div>
          {error ? <p className="result-count" role="alert">Impossible de charger les annonces : {(error as Error).message}</p> : null}
          {cumul.length > 0 ? (
            <div className="story-grid">
              {cumul.map((story) => (
                <StoryCard key={story.id} story={story} onOpen={(s) => setParam("annonce", s.slug)} />
              ))}
            </div>
          ) : !isLoading && !error ? (
            <div className="empty-state" role="status">
              <span className="eyebrow">Aucune annonce dans cette sélection</span>
              <p>Essayez un autre type ou un autre centre.</p>
              <button className="button button--outline" type="button" onClick={() => setParams({})}>
                Voir toutes les annonces
              </button>
            </div>
          ) : null}
          {hasMore ? (
            <div className="section-action">
              <button className="button button--outline" type="button" onClick={() => setPage((p) => p + 1)}>
                Afficher plus d’annonces
              </button>
            </div>
          ) : null}
        </section>

        <section className="journal-cta page-container">
          <div>
            <span className="eyebrow">Poursuivre la découverte</span>
            <h2>Des idées aux centres de recherche.</h2>
          </div>
          <Link className="button button--outline" to="/centres">
            Explorer les centres <ArrowUpRight size={17} aria-hidden="true" />
          </Link>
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
