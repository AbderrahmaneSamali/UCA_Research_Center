import { ArrowRight, ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";
import type { CentreResume } from "../../lib/centres-api";

export function SectionHeading({
  eyebrow,
  title,
  description,
  align = "left",
  id,
}: {
  eyebrow: string;
  title: string;
  description?: string;
  align?: "left" | "center";
  id?: string;
}) {
  return (
    <div className={`section-heading section-heading--${align}`}>
      <span className="eyebrow">{eyebrow}</span>
      <h2 id={id}>{title}</h2>
      {description ? <p>{description}</p> : null}
    </div>
  );
}

export function CenterCard({
  center,
  index,
}: {
  center: CentreResume;
  index: string;
}) {
  return (
    <article className={`center-card center-card--${center.accent}`}>
      <Link
        className="center-card__image-link"
        to={`/centres/${center.slug}`}
        aria-label={`Découvrir le centre ${center.nom}`}
      >
        {center.image_url ? (
          <img
            className="center-card__image"
            src={center.image_url}
            alt={center.image_alt ?? ""}
            width="720"
            height="540"
            loading="lazy"
          />
        ) : (
          <span className="center-card__image center-card__image--empty" aria-hidden="true" />
        )}
        <span className="center-card__index">{index}</span>
      </Link>
      <div className="center-card__body">
        <div className="center-card__meta">
          <span className="eyebrow">{center.descripteur}</span>
          {center.acronyme ? <span className="center-card__acronym">{center.acronyme}</span> : null}
        </div>
        <h3>{center.nom}</h3>
        {center.resume ? <p>{center.resume}</p> : null}
        {center.mots_cles.length > 0 ? (
          <div className="center-card__keywords" aria-label="Thèmes">
            {center.mots_cles.slice(0, 3).map((keyword) => (
              <span className="keyword-chip" key={keyword}>
                {keyword}
              </span>
            ))}
          </div>
        ) : null}
        <Link className="text-link" to={`/centres/${center.slug}`}>
          Découvrir le centre <ArrowRight size={16} aria-hidden="true" />
        </Link>
      </div>
    </article>
  );
}

export function DemoLabel({ children = "Exemple démo" }: { children?: string }) {
  return <span className="demo-label">{children}</span>;
}

export function EyebrowLink({
  to,
  children,
}: {
  to: string;
  children: string;
}) {
  return (
    <Link className="eyebrow-link" to={to}>
      {children} <ArrowUpRight size={14} aria-hidden="true" />
    </Link>
  );
}
