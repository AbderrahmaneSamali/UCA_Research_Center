import { ArrowDownRight, ArrowRight, MoveUpRight } from "lucide-react";
import { Link } from "react-router-dom";
import { CenterCard, SectionHeading } from "../../components/research/ResearchBlocks";
import { ResearchImage } from "../../components/research/ResearchImage";
import { SiteLayout } from "../../components/research/SiteChrome";
import { usePublicAnnonces, usePublicCentres } from "../../hooks/usePublicData";
import { formatDate } from "../../lib/centres-api";

const deux = (n: number) => String(n).padStart(2, "0");

export default function HomePage() {
  const { data: centresData, isLoading } = usePublicCentres();
  const { data: annoncesData } = usePublicAnnonces({ per_page: 3 });
  const centres = centresData?.data ?? [];
  const stats = centresData?.statistiques;
  const annonces = annoncesData?.data ?? [];
  const featured = annonces[0];

  return (
    <SiteLayout>
      <main className="page-enter">
        <section className="home-hero page-container" aria-labelledby="home-title">
          <div className="home-hero__copy">
            <span className="eyebrow eyebrow--with-rule">Centres thématiques de recherche</span>
            <h1 id="home-title">
              La recherche
              <br />
              <em>en mouvement.</em>
            </h1>
            <p className="home-hero__lead">
              Des savoirs pour lire le présent, relier les disciplines et imaginer de nouvelles façons d’agir.
            </p>
            <div className="hero-actions">
              <Link className="button button--primary" to="/centres">
                Explorer les centres <MoveUpRight size={17} aria-hidden="true" />
              </Link>
              <Link className="button button--quiet" to="/actualites">
                Les actualités <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </div>
            <div className="home-hero__footnote">
              <span className="pulse-dot" aria-hidden="true" />
              <span>
                {stats
                  ? `${stats.centres} centre${stats.centres > 1 ? "s" : ""} · ${stats.chercheurs} chercheurs · ${stats.doctorants} doctorants`
                  : "Des centres · des questions ouvertes"}
              </span>
            </div>
          </div>

          <figure className="home-hero__visual">
            <div className="home-hero__image-wrap">
              <ResearchImage className="home-hero__image" slot="home.hero" priority />
              <div className="hero-stamp" aria-label="Explorer, relier, transformer">
                <span>Explorer</span>
                <span className="hero-stamp__dot" aria-hidden="true" />
                <span>Relier</span>
                <span className="hero-stamp__dot" aria-hidden="true" />
                <span>Transformer</span>
              </div>
            </div>
            <figcaption>
              <span>Un portail pour découvrir les idées en mouvement</span>
              <span aria-hidden="true">01 — {deux(Math.max(centres.length, 1))}</span>
            </figcaption>
          </figure>

          <a className="hero-scroll" href="#centres">
            <ArrowDownRight size={16} aria-hidden="true" />
            <span>Défiler pour explorer</span>
          </a>
        </section>

        <section className="centers-section section-space" id="centres" aria-labelledby="centers-title">
          <div className="page-container">
            <div className="section-topline">
              <span className="eyebrow">Université Cadi Ayyad · Marrakech</span>
              <span className="section-index" aria-hidden="true">
                01 / 03
              </span>
            </div>
            <SectionHeading
              eyebrow={centres.length > 1 ? `${centres.length} centres, des perspectives multiples` : "Les centres thématiques"}
              title="Explorer les questions qui nous rapprochent."
              description="Du numérique aux transformations des sociétés, découvrez des portes d’entrée vers des sujets qui traversent notre époque."
              id="centers-title"
            />
            {isLoading ? <p className="result-count">Chargement des centres…</p> : null}
            <div className="center-card-grid">
              {centres.slice(0, 6).map((center, index) => (
                <CenterCard center={center} index={deux(index + 1)} key={center.slug} />
              ))}
            </div>
            <div className="section-action">
              <Link className="button button--outline" to="/centres">
                {centres.length > 6 ? `Voir les ${centres.length} centres` : "Découvrir nos centres"}{" "}
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>

        <section className="manifesto-section section-space" aria-labelledby="manifesto-title">
          <div className="manifesto-section__inner page-container">
            <div className="manifesto-section__aside">
              <span className="eyebrow">Une recherche ouverte</span>
              <span className="manifesto-section__number" aria-hidden="true">
                02
              </span>
            </div>
            <div className="manifesto-section__content">
              <h2 id="manifesto-title">
                Comprendre les transformations.
                <br />
                <em>Construire des possibles.</em>
              </h2>
              <p>
                Les grandes questions ne tiennent pas dans une seule discipline. Les centres thématiques mettent en
                lumière les croisements entre méthodes, idées et territoires — et invitent à poursuivre l’exploration.
              </p>
              <div className="manifesto-section__links">
                {centres.slice(0, 4).map((c) => (
                  <Link key={c.slug} to={`/centres/${c.slug}`}>
                    {c.nom} <ArrowRight size={15} aria-hidden="true" />
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </section>

        {featured ? (
          <section className="journal-section section-space" aria-labelledby="journal-title">
            <div className="page-container">
              <div className="journal-heading">
                <SectionHeading
                  eyebrow="Actualités des centres"
                  title="La recherche en partage."
                  description="Séminaires, conférences, appels à projets et nouvelles des équipes."
                  id="journal-title"
                />
                <Link className="text-link" to="/actualites">
                  Toutes les actualités <ArrowRight size={16} aria-hidden="true" />
                </Link>
              </div>
              <Link
                className="featured-story"
                to={`/actualites?annonce=${featured.slug}`}
                aria-label={`Lire : ${featured.titre}`}
              >
                <div className="featured-story__image">
                  {featured.photo_url ? (
                    <img className="featured-story__photo" src={featured.photo_url} alt={featured.photo_alt ?? ""} loading="lazy" />
                  ) : (
                    <ResearchImage className="featured-story__photo" slot="actualites.regards-croises" />
                  )}
                </div>
                <div className="featured-story__copy">
                  <div className="story-meta">
                    <span>{featured.type_label}</span>
                    <span>{featured.centre?.acronyme ?? featured.centre?.nom}</span>
                  </div>
                  <h3>{featured.titre}</h3>
                  {featured.resume ? <p>{featured.resume}</p> : null}
                  <span className="text-link">
                    Lire l’annonce <ArrowRight size={16} aria-hidden="true" />
                  </span>
                </div>
              </Link>
              <div className="journal-bottom">
                <span className="eyebrow">Publiée le {formatDate(featured.publie_at)}</span>
                <Link className="round-link" to="/actualites" aria-label="Toutes les actualités">
                  <ArrowRight size={18} aria-hidden="true" />
                </Link>
              </div>
            </div>
          </section>
        ) : null}

        <section className="closing-section" aria-labelledby="closing-title">
          <div className="closing-section__inner page-container">
            <div>
              <span className="eyebrow">À vous de choisir le point de départ</span>
              <h2 id="closing-title">Une question vous anime&nbsp;?</h2>
            </div>
            <Link className="button button--light" to="/centres">
              Trouver votre centre <MoveUpRight size={17} aria-hidden="true" />
            </Link>
          </div>
        </section>
      </main>
    </SiteLayout>
  );
}
