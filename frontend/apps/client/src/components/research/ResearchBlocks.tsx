import { ArrowRight } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import type { CentreResume } from "../../lib/centres-api";
import { useLangue } from "../../lib/i18n";
import { CentreIllustration } from "./CentreIllustration";
import { hasText } from "./RichText";

export function SectionHeading({
  eyebrow,
  title,
  description,
  id,
}: {
  eyebrow?: string;
  title: string;
  description?: ReactNode;
  id?: string;
}) {
  return (
    <div className="section-heading">
      {eyebrow ? <span className="eyebrow">{eyebrow}</span> : null}
      <h2 id={id}>{title}</h2>
      {description ? <p>{description}</p> : null}
    </div>
  );
}

/** A centre in a grid. The title link covers the whole card. */
export function CenterCard({ center, headingLevel = 3 }: { center: CentreResume; headingLevel?: 2 | 3 }) {
  const Heading = headingLevel === 2 ? "h2" : "h3";
  const { t } = useLangue();
  // Names, summaries and keywords are written in French by the centres.
  return (
    <article className="center-card">
      <div className="center-card__media">
        {center.image_url ? (
          <img
            className="center-card__image"
            src={center.image_url}
            alt={center.image_alt ?? ""}
            width="720"
            height="450"
            loading="lazy"
          />
        ) : (
          <CentreIllustration centre={center} />
        )}
      </div>
      <div className="center-card__body">
        {center.descripteur || center.acronyme ? (
          <div className="center-card__meta" lang="fr">
            {center.descripteur ? <span>{center.descripteur}</span> : <span />}
            {center.acronyme ? <span className="center-card__acronym">{center.acronyme}</span> : null}
          </div>
        ) : null}
        <Heading lang="fr">
          <Link className="card-link" to={`/centres/${center.slug}`}>
            {center.nom}
          </Link>
        </Heading>
        {hasText(center.resume) ? (
          <p lang="fr">{center.resume}</p>
        ) : (
          <p className="center-card__pending">{t.card.pending}</p>
        )}
        {center.mots_cles.length > 0 ? (
          <ul className="chip-list center-card__keywords" aria-label={t.card.themes} lang="fr">
            {center.mots_cles.slice(0, 4).map((keyword) => (
              <li className="keyword-chip" key={keyword}>
                {keyword}
              </li>
            ))}
          </ul>
        ) : null}
        <span className="text-link center-card__more" aria-hidden="true">
          {t.card.viewProfile} <ArrowRight size={16} />
        </span>
      </div>
    </article>
  );
}
