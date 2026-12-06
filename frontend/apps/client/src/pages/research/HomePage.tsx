import { ArrowRight } from "lucide-react";
import { useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { nomCourt } from "../../components/research/format";
import { CentresTiles, PresentationSections } from "../../components/research/PresentationSections";
import { SectionHeading } from "../../components/research/ResearchBlocks";
import { ResearchImage } from "../../components/research/ResearchImage";
import { SiteLayout } from "../../components/research/SiteChrome";
import { espaceHome, useCentresAuth } from "../../hooks/useCentresAuth";
import { usePublicAnnonces, usePublicCentres } from "../../hooks/usePublicData";
import { formatDate } from "../../lib/centres-api";
import { useLangue } from "../../lib/i18n";

export default function HomePage() {
  const { user } = useCentresAuth();
  const { t } = useLangue();
  const { hash, key } = useLocation();
  const { data: centresData } = usePublicCentres();
  const { data: annoncesData } = usePublicAnnonces({ per_page: 3 });
  const centres = centresData?.data ?? [];
  const stats = centresData?.statistiques;
  const featured = annoncesData?.data[0];

  // Open at the section named in the address (/#missions, or the menu's
  // « Présentation »). The router scrolls to the top on a new page first, so
  // wait for it; the key changes even when the same link is followed again.
  useEffect(() => {
    if (!hash) return;
    const timer = window.setTimeout(() => {
      document.getElementById(decodeURIComponent(hash.slice(1)))?.scrollIntoView({ behavior: "instant" });
    }, 60);
    return () => window.clearTimeout(timer);
  }, [hash, key]);

  // Hard facts for the first screen. The figures follow the database, so
  // only those above zero are shown and every label agrees with its count.
  const facts = stats
    ? [
        { key: "centres", value: stats.centres, label: t.words.centre(stats.centres) },
        { key: "chercheurs", value: stats.chercheurs, label: t.words.researcher(stats.chercheurs) },
        { key: "doctorants", value: stats.doctorants, label: t.words.doctoral(stats.doctorants) },
        { key: "axes", value: stats.axes, label: t.words.area(stats.axes) },
      ].filter((fact) => fact.value > 0)
    : [];

  return (
    <SiteLayout>
      <main id="contenu">
        <section className="home-hero page-container" aria-labelledby="home-title">
          <div className="home-hero__copy enter">
            <h1 id="home-title">{t.home.title}</h1>
            <p className="lead home-hero__lead">{t.home.lead}</p>
            <div className="hero-actions">
              <Link className="button button--primary" to="/centres">
                {t.home.exploreCentres} <ArrowRight size={17} aria-hidden="true" />
              </Link>
              <Link className="button button--secondary" to="/actualites">
                {t.home.seeNews}
              </Link>
            </div>
            {facts.length > 0 ? (
              <ul className="fact-list" aria-label={t.home.facts}>
                {facts.map((fact) => (
                  <li key={fact.key}>
                    <strong>{fact.value}</strong>
                    <span>{fact.label}</span>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
          <div className="home-hero__visual">
            <ResearchImage className="home-hero__image enter-photo" slot="home.hero" priority />
          </div>
        </section>

        <PresentationSections />

        {featured ? (
          <section className="home-section section-space" aria-labelledby="journal-title">
            <div className="page-container">
              <div className="section-head">
                <SectionHeading title={t.home.newsTitle} description={t.home.newsDescription} id="journal-title" />
                <Link className="text-link" to="/actualites">
                  {t.home.allNews} <ArrowRight size={16} aria-hidden="true" />
                </Link>
              </div>
              <article className="featured-story">
                <div className="featured-story__image">
                  {featured.photo_url ? (
                    <img
                      className="featured-story__photo"
                      src={featured.photo_url}
                      alt={featured.photo_alt ?? ""}
                      loading="lazy"
                    />
                  ) : (
                    <ResearchImage className="featured-story__photo" slot="actualites.regards-croises" />
                  )}
                </div>
                <div className="featured-story__copy">
                  <div className="story-meta">
                    <span>{t.announcement.types[featured.type] ?? featured.type_label}</span>
                    {featured.centre ? <span>{nomCourt(featured.centre)}</span> : null}
                    <span>{t.announcement.publishedOn(formatDate(featured.publie_at, false, t.locale))}</span>
                  </div>
                  <h3 lang="fr">
                    <Link className="card-link" to={`/actualites?annonce=${featured.slug}`}>
                      {featured.titre}
                    </Link>
                  </h3>
                  {featured.resume ? <p lang="fr">{featured.resume}</p> : null}
                  <span className="text-link" aria-hidden="true">
                    {t.announcement.read} <ArrowRight size={16} />
                  </span>
                </div>
              </article>
            </div>
          </section>
        ) : null}

        {/* The missions above are tinted: alternate with the news, if any. */}
        <CentresTiles centres={centres} tinted={Boolean(featured)} />

        <section className="closing-band" aria-labelledby="closing-title">
          <div className="closing-band__inner page-container">
            <div>
              <h2 id="closing-title">{t.home.closingTitle}</h2>
              <p>{t.home.closingText}</p>
            </div>
            <Link className="button button--on-dark" to={user ? espaceHome(user) : "/connexion"}>
              {user ? t.home.openMyArea : t.home.goToManagersArea}
            </Link>
          </div>
        </section>
      </main>
    </SiteLayout>
  );
}
