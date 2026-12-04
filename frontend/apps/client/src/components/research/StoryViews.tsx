import type { ReactNode } from "react";
import { ArrowRight, ArrowUpRight, CalendarDays, MapPin } from "lucide-react";
import { Link } from "react-router-dom";
import { formatDate, type AnnoncePublique } from "@/lib/centres-api";
import { useLangue } from "@/lib/i18n";
import { nomCourt } from "./format";
import { RichText } from "./RichText";

/*
 * An annonce as the news page shows it: the card in the list and the
 * article that opens from it. The managers' previews reuse both, so what
 * they check is exactly what visitors will see.
 */

export function StoryCard({ story, onOpen }: { story: AnnoncePublique; onOpen: (story: AnnoncePublique) => void }) {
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

/**
 * The opened annonce. `topAction` takes the close button of the reading
 * dialog; `preview` keeps the reader on the page (the link to the centre
 * would leave a form being edited).
 */
export function StoryArticle({
  story,
  topAction,
  onCentre,
  preview,
  titleId,
}: {
  story: AnnoncePublique;
  topAction?: ReactNode;
  onCentre?: () => void;
  preview?: boolean;
  titleId?: string;
}) {
  const { t } = useLangue();
  return (
    <article className="story-dialog__article">
      <div className="story-dialog__top">
        <div className="story-meta">
          <span>{t.announcement.types[story.type] ?? story.type_label}</span>
          <span>{t.announcement.publishedOn(formatDate(story.publie_at ?? new Date().toISOString(), false, t.locale))}</span>
        </div>
        {topAction}
      </div>
      <h2 id={titleId} lang="fr">
        {story.titre}
      </h2>
      {story.photo_url ? <img className="story-dialog__photo" src={story.photo_url} alt={story.photo_alt ?? ""} /> : null}
      {story.date_evenement || story.lieu ? (
        <p className="story-dialog__facts">
          {story.date_evenement ? (
            <span>
              <CalendarDays size={14} aria-hidden="true" /> {formatDate(story.date_evenement, false, t.locale)}
            </span>
          ) : null}
          {story.lieu ? (
            <span lang="fr">
              <MapPin size={14} aria-hidden="true" /> {story.lieu}
            </span>
          ) : null}
        </p>
      ) : null}
      {story.resume ? (
        <p className="story-dialog__summary" lang="fr">
          {story.resume}
        </p>
      ) : null}
      {story.description && story.description.trim() ? (
        <div className="story-dialog__body">
          <RichText text={story.description} />
        </div>
      ) : null}
      {story.lien_externe || story.centre ? (
        <div className="story-dialog__links">
          {story.lien_externe ? (
            <a className="text-link" href={story.lien_externe} target="_blank" rel="noopener noreferrer">
              {t.announcement.learnMore} <ArrowUpRight size={16} aria-hidden="true" />
              <span className="sr-only"> {t.chrome.newTab}</span>
            </a>
          ) : null}
          {story.centre ? (
            preview ? (
              <span className="text-link">
                {t.announcement.viewCentre(nomCourt(story.centre))} <ArrowRight size={16} aria-hidden="true" />
              </span>
            ) : (
              <Link className="text-link" to={`/centres/${story.centre.slug}`} onClick={onCentre}>
                {t.announcement.viewCentre(nomCourt(story.centre))} <ArrowRight size={16} aria-hidden="true" />
              </Link>
            )
          ) : null}
        </div>
      ) : null}
    </article>
  );
}
