import { useEffect, useRef, useState } from "react";
import { ArrowRight, ArrowUpRight, CalendarDays, MapPin, X } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { Link, useSearchParams } from "react-router-dom";
import { SiteLayout } from "../../components/research/SiteChrome";
import { usePublicAnnonces, usePublicCentres } from "../../hooks/usePublicData";
import { RichText } from "../../components/research/RichText";
import { nomCourt } from "../../components/research/format";
import { formatDate, publicApi, TYPES_ANNONCE, type AnnoncePublique, type TypeAnnonce } from "../../lib/centres-api";
import { useLangue } from "../../lib/i18n";

function StoryCard({ story, onOpen }: { story: AnnoncePublique; onOpen: (story: AnnoncePublique) => void }) {
  const { t } = useLangue();
  return (
    <article className={`story-card${story.photo_url ? " story-card--featured" : ""}`}>
      {/* The title sits above the picture */}
      <div className="story-card__head">
        <div className="story-meta">
          <span>{t.announcement.types[story.type] ?? story.type_label}</span>
          {story.date_evenement ? (
            <span>
              <CalendarDays size={14} aria-hidden="true" /> {formatDate(story.date_evenement, false, t.locale)}
            </span>
          ) : null}
        </div>
        <h3 lang="fr">{story.titre}</h3>
      </div>
      {story.photo_url ? (
        <div className="story-card__media">
          <img className="story-card__image" src={story.photo_url} alt={story.photo_alt ?? ""} loading="lazy" />
        </div>
      ) : null}
      <div className="story-card__content">
        {story.resume ? <p lang="fr">{story.resume}</p> : null}
        <div className="story-card__footer">
          {story.centre ? <span lang="fr">{nomCourt(story.centre)}</span> : <span>{t.announcement.university}</span>}
          <button className="text-link card-link" type="button" onClick={() => onOpen(story)}>
            {t.announcement.read} <ArrowRight size={16} aria-hidden="true" />
            <span className="sr-only">
              {t.chrome.colon}
              <span lang="fr">{story.titre}</span>
            </span>
          </button>
        </div>
      </div>
    </article>
  );
}

export default function NewsPage() {
  const [params, setParams] = useSearchParams();
  const { t } = useLangue();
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
          <nav className="breadcrumbs" aria-label={t.chrome.breadcrumb}>
            <Link to="/">{t.chrome.home}</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">{t.chrome.news}</span>
          </nav>
          <h1 className="page-title" id="news-title">
            {t.news.title}
          </h1>
          <p className="lead">{t.news.lead}</p>
        </section>

        <section className="page-container" aria-label={t.news.filterRegion}>
          <div className="toolbar">
            <div className="toolbar__row" role="group" aria-label={t.news.filterByType}>
              <span className="toolbar__label">{t.news.type}</span>
              <button className="filter-pill" type="button" aria-pressed={!type} onClick={() => setParam("type", null)}>
                {t.news.all}
              </button>
              {(Object.keys(TYPES_ANNONCE) as TypeAnnonce[]).map((cle) => (
                <button
                  className="filter-pill"
                  type="button"
                  key={cle}
                  aria-pressed={type === cle}
                  onClick={() => setParam("type", type === cle ? null : cle)}
                >
                  {t.announcement.types[cle]}
                </button>
              ))}
            </div>
            <label className="select-field">
              <span className="toolbar__label">{t.news.centre}</span>
              <select name="centre" value={centre} onChange={(e) => setParam("centre", e.target.value || null)}>
                <option value="">{t.news.allCentres}</option>
                {(centresData?.data ?? []).map((c) => (
                  <option key={c.slug} value={c.slug} lang="fr">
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
              {t.news.results}
            </h2>
            <p className="result-count" aria-live="polite">
              {isLoading && page === 1 ? t.news.loading : t.counts.announcements(total)}
            </p>
          </div>
          {error ? (
            <p className="result-count" role="alert">
              {t.news.loadError((error as Error).message)}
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
              <h3>{t.news.emptyTitle}</h3>
              <p>{t.news.emptyText}</p>
              <button className="button button--secondary" type="button" onClick={() => setParams({})}>
                {t.news.seeAll}
              </button>
            </div>
          ) : null}
          {hasMore ? (
            <div className="list-more">
              <button className="button button--secondary" type="button" onClick={() => setPage((p) => p + 1)}>
                {t.news.more}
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
                  <span>{t.announcement.types[active.type] ?? active.type_label}</span>
                  <span>{t.announcement.publishedOn(formatDate(active.publie_at, false, t.locale))}</span>
                </div>
                <button
                  className="icon-button icon-button--close"
                  type="button"
                  aria-label={t.announcement.close}
                  onClick={closeDialog}
                >
                  <X size={19} aria-hidden="true" />
                </button>
              </div>
              <h2 id="story-dialog-title" lang="fr">
                {active.titre}
              </h2>
              {active.photo_url ? <img className="story-dialog__photo" src={active.photo_url} alt={active.photo_alt ?? ""} /> : null}
              {active.date_evenement || active.lieu ? (
                <p className="story-dialog__facts">
                  {active.date_evenement ? (
                    <span>
                      <CalendarDays size={14} aria-hidden="true" /> {formatDate(active.date_evenement, false, t.locale)}
                    </span>
                  ) : null}
                  {active.lieu ? (
                    <span lang="fr">
                      <MapPin size={14} aria-hidden="true" /> {active.lieu}
                    </span>
                  ) : null}
                </p>
              ) : null}
              {active.resume ? (
                <p className="story-dialog__summary" lang="fr">
                  {active.resume}
                </p>
              ) : null}
              {active.description && active.description.trim() ? (
                <div className="story-dialog__body">
                  <RichText text={active.description} />
                </div>
              ) : null}
              {active.lien_externe || active.centre ? (
                <div className="story-dialog__links">
                  {active.lien_externe ? (
                    <a className="text-link" href={active.lien_externe} target="_blank" rel="noopener noreferrer">
                      {t.announcement.learnMore} <ArrowUpRight size={16} aria-hidden="true" />
                      <span className="sr-only"> {t.chrome.newTab}</span>
                    </a>
                  ) : null}
                  {active.centre ? (
                    <Link className="text-link" to={`/centres/${active.centre.slug}`} onClick={closeDialog}>
                      {t.announcement.viewCentre(nomCourt(active.centre))} <ArrowRight size={16} aria-hidden="true" />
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
