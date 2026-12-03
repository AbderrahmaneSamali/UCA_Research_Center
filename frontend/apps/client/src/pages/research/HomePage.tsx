import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { CenterCard, SectionHeading } from "../../components/research/ResearchBlocks";
import { ResearchImage } from "../../components/research/ResearchImage";
import { SiteLayout } from "../../components/research/SiteChrome";
import { espaceHome, useCentresAuth } from "../../hooks/useCentresAuth";
import { usePublicAnnonces, usePublicCentres } from "../../hooks/usePublicData";
import { formatDate } from "../../lib/centres-api";

export default function HomePage() {
  const { user } = useCentresAuth();
  const { data: centresData, isLoading } = usePublicCentres();
  const { data: annoncesData } = usePublicAnnonces({ per_page: 3 });
  const centres = centresData?.data ?? [];
  const stats = centresData?.statistiques;
  const featured = annoncesData?.data[0];

  // Hard facts for the first screen: only figures above zero.
  const facts = stats
    ? [
        { value: stats.centres, label: stats.centres > 1 ? "centres" : "centre" },
        { value: stats.chercheurs, label: stats.chercheurs > 1 ? "chercheurs" : "chercheur" },
        { value: stats.doctorants, label: stats.doctorants > 1 ? "doctorants" : "doctorant" },
        { value: stats.axes, label: stats.axes > 1 ? "axes de recherche" : "axe de recherche" },
      ].filter((fact) => fact.value > 0)
    : [];

  return (
    <SiteLayout>
      <main id="contenu">
        <section className="home-hero page-container" aria-labelledby="home-title">
          <div className="home-hero__copy enter">
            <h1 id="home-title">Centres thématiques de recherche de l’Université Cadi Ayyad</h1>
            <p className="lead home-hero__lead">
              Chaque centre réunit des chercheurs de plusieurs facultés autour de questions communes. Consultez
              leurs axes, leurs équipes, leurs projets et leurs actualités.
            </p>
            <div className="hero-actions">
              <Link className="button button--primary" to="/centres">
                Explorer les centres <ArrowRight size={17} aria-hidden="true" />
              </Link>
              <Link className="button button--secondary" to="/actualites">
                Voir les actualités
              </Link>
            </div>
            {facts.length > 0 ? (
              <ul className="fact-list" aria-label="Le réseau en chiffres">
                {facts.map((fact) => (
                  <li key={fact.label}>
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
              <SectionHeading
                title="Les centres"
                description="Le domaine, les axes de recherche et l’équipe de chaque centre, sur une fiche."
                id="centers-title"
              />
              {centres.length > 0 ? (
                <Link className="text-link" to="/centres">
                  {centres.length > 4 ? `Voir les ${centres.length} centres` : "Rechercher un centre"}{" "}
                  <ArrowRight size={16} aria-hidden="true" />
                </Link>
              ) : null}
            </div>
            {isLoading ? (
              <p className="result-count" role="status">
                Chargement des centres…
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
            <SectionHeading title="Une recherche organisée par thèmes" id="about-title" />
            <div className="about-band__body">
              <p>
                Les grandes questions ne tiennent pas dans une seule discipline. Un centre thématique réunit des
                enseignants-chercheurs de plusieurs établissements et laboratoires autour d’axes partagés, avec leurs
                doctorants et leurs partenaires.
              </p>
              {centres.length > 0 ? (
                <ul className="link-list">
                  {centres.slice(0, 6).map((c) => (
                    <li key={c.slug}>
                      <Link to={`/centres/${c.slug}`}>
                        <span>
                          {c.nom}
                          {c.acronyme && !c.nom.includes(c.acronyme) ? <small>{c.acronyme}</small> : null}
                        </span>
                        <ArrowRight size={18} aria-hidden="true" />
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          </div>
        </section>

        {featured ? (
          <section className="home-section section-space" aria-labelledby="journal-title">
            <div className="page-container">
              <div className="section-head">
                <SectionHeading
                  title="Actualités"
                  description="Séminaires, conférences, appels à projets et nouvelles des équipes."
                  id="journal-title"
                />
                <Link className="text-link" to="/actualites">
                  Toutes les actualités <ArrowRight size={16} aria-hidden="true" />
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
                    <span>{featured.type_label}</span>
                    {featured.centre ? <span>{featured.centre.acronyme ?? featured.centre.nom}</span> : null}
                    <span>Publiée le {formatDate(featured.publie_at)}</span>
                  </div>
                  <h3>
                    <Link className="card-link" to={`/actualites?annonce=${featured.slug}`}>
                      {featured.titre}
                    </Link>
                  </h3>
                  {featured.resume ? <p>{featured.resume}</p> : null}
                  <span className="text-link" aria-hidden="true">
                    Lire l’annonce <ArrowRight size={16} />
                  </span>
                </div>
              </article>
            </div>
          </section>
        ) : null}

        <section className="closing-band" aria-labelledby="closing-title">
          <div className="closing-band__inner page-container">
            <div>
              <h2 id="closing-title">Vous coordonnez un centre&nbsp;?</h2>
              <p>Mettez à jour sa fiche, son équipe et ses annonces depuis l’espace des responsables.</p>
            </div>
            <Link className="button button--on-dark" to={user ? espaceHome(user) : "/connexion"}>
              {user ? "Ouvrir mon espace" : "Accéder à l’espace responsables"}
            </Link>
          </div>
        </section>
      </main>
    </SiteLayout>
  );
}
