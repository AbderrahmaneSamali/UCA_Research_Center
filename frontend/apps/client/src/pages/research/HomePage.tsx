import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { nomCourt } from "../../components/research/format";
import { CenterCard, SectionHeading } from "../../components/research/ResearchBlocks";
import { ResearchImage } from "../../components/research/ResearchImage";
import { SiteLayout } from "../../components/research/SiteChrome";
import { espaceHome, useCentresAuth } from "../../hooks/useCentresAuth";
import { usePublicAnnonces, usePublicCentres } from "../../hooks/usePublicData";
import { formatDate } from "../../lib/centres-api";
import { useLangue } from "../../lib/i18n";

/** Centres listed by name in the "about" band before the "see all" link. */
const CENTRES_EN_LISTE = 6;

export default function HomePage() {
  const { user } = useCentresAuth();
  const { t } = useLangue();
  const { data: centresData, isLoading } = usePublicCentres();
  const { data: annoncesData } = usePublicAnnonces({ per_page: 3 });
  const centres = centresData?.data ?? [];
  const stats = centresData?.statistiques;
  const featured = annoncesData?.data[0];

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

        <section className="home-section section-space" id="centres" aria-labelledby="centers-title">
          <div className="page-container">
            <div className="section-head">
              <SectionHeading title={t.home.centresTitle} description={t.home.centresDescription} id="centers-title" />
              {centres.length > 0 ? (
                <Link className="text-link" to="/centres">
                  {centres.length > 4 ? t.home.seeAllCentres(centres.length) : t.home.findCentre}{" "}
                  <ArrowRight size={16} aria-hidden="true" />
                </Link>
              ) : null}
            </div>
            {isLoading ? (
              <p className="result-count" role="status">
                {t.home.loadingCentres}
              </p>
            ) : null}
            <div className="center-card-grid">
              {centres.slice(0, 4).map((center) => (
                <CenterCard center={center} key={center.slug} />
              ))}
            </div>
          </div>
        </section>

        <section className="home-section home-section--tinted section-space" aria-labelledby="about-title">
          <div className="about-band page-container">
            <SectionHeading title={t.home.aboutTitle} id="about-title" />
            <div className="about-band__body">
              <p>{t.home.aboutText}</p>
              <Link className="text-link" to="/presentation">
                {t.home.aboutLink} <ArrowRight size={16} aria-hidden="true" />
              </Link>
              {centres.length > 0 ? (
                <ul className="link-list">
                  {centres.slice(0, CENTRES_EN_LISTE).map((c) => (
                    <li key={c.slug}>
                      <Link to={`/centres/${c.slug}`}>
                        <span lang="fr">
                          {c.nom}
                          {c.acronyme && !c.nom.includes(c.acronyme) ? <small>{c.acronyme}</small> : null}
                        </span>
                        <ArrowRight size={18} aria-hidden="true" />
                      </Link>
                    </li>
                  ))}
                  {centres.length > CENTRES_EN_LISTE ? (
                    <li>
                      <Link to="/centres">
                        <span>{t.home.seeAllCentres(centres.length)}</span>
                        <ArrowRight size={18} aria-hidden="true" />
                      </Link>
                    </li>
                  ) : null}
                </ul>
              ) : null}
            </div>
          </div>
        </section>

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
