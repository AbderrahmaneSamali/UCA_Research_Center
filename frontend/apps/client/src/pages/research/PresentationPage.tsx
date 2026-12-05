import {
  ArrowDown,
  ArrowRight,
  FlaskConical,
  Globe,
  Handshake,
  Landmark,
  Layers,
  Lightbulb,
  Network,
  Orbit,
  Users,
  type LucideIcon,
} from "lucide-react";
import { useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { SectionHeading } from "../../components/research/ResearchBlocks";
import { ResearchImage } from "../../components/research/ResearchImage";
import { SiteLayout } from "../../components/research/SiteChrome";
import { usePublicCentres } from "../../hooks/usePublicData";
import { useLangue } from "../../lib/i18n";

const PILLAR_ICONS: LucideIcon[] = [Network, Globe, Handshake, Landmark];
const FLOW_ICONS: LucideIcon[] = [FlaskConical, Orbit, Users];
const MISSION_ICONS: LucideIcon[] = [Layers, Lightbulb, Globe];

const deuxChiffres = (n: number) => String(n).padStart(2, "0");

/** Static page: what the thematic research centres are, their objectives and missions. */
export default function PresentationPage() {
  const { t } = useLangue();
  const p = t.presentation;
  const { hash } = useLocation();
  const { data: centresData } = usePublicCentres();
  const centres = centresData?.data ?? [];

  // Open at the section named in the address (/presentation#missions). The
  // router scrolls to the top on a new page first, so wait for it.
  useEffect(() => {
    if (!hash) return;
    const timer = window.setTimeout(() => {
      document.getElementById(decodeURIComponent(hash.slice(1)))?.scrollIntoView({ behavior: "instant" });
    }, 60);
    return () => window.clearTimeout(timer);
  }, [hash]);
  const totalMissions = p.missions.groups.reduce((total, group) => total + group.items.length, 0);
  // Missions are numbered 1 to 13 across the three groups.
  const debutGroupe = p.missions.groups.map((_, index) =>
    p.missions.groups.slice(0, index).reduce((total, group) => total + group.items.length, 0),
  );

  return (
    <SiteLayout>
      <main id="contenu">
        <section className="about-hero page-container" aria-labelledby="about-title">
          <div className="about-hero__copy enter">
            <nav className="breadcrumbs" aria-label={t.chrome.breadcrumb}>
              <Link to="/">{t.chrome.home}</Link>
              <span aria-hidden="true">/</span>
              <span aria-current="page">{t.chrome.about}</span>
            </nav>
            <h1 id="about-title">{p.title}</h1>
            <p className="lead">{p.lead}</p>
            <nav className="about-jump" aria-label={p.jumpLinks.label}>
              <a href="#piliers">
                {p.jumpLinks.pillars} <ArrowDown size={15} aria-hidden="true" />
              </a>
              <a href="#objectifs">
                {p.jumpLinks.objectives} <ArrowDown size={15} aria-hidden="true" />
              </a>
              <a href="#missions">
                {p.jumpLinks.missions} <ArrowDown size={15} aria-hidden="true" />
              </a>
            </nav>
          </div>
          <div className="about-hero__visual">
            <div className="about-hero__frame">
              <ResearchImage className="about-hero__image enter-photo" slot="centres.d2t-m" priority />
            </div>
            <ul className="about-figures" aria-label={p.figures.label}>
              <li>
                <strong>{p.pillars.items.length}</strong>
                <span>{p.figures.pillars}</span>
              </li>
              <li>
                <strong>{p.objectives.items.length}</strong>
                <span>{p.figures.objectives}</span>
              </li>
              <li>
                <strong>{totalMissions}</strong>
                <span>{p.figures.missions}</span>
              </li>
            </ul>
          </div>
        </section>

        <section className="about-intro section-space" aria-labelledby="intro-title">
          <div className="about-intro__grid page-container">
            <div className="about-intro__lead">
              <span className="eyebrow">{p.intro.eyebrow}</span>
              <h2 className="about-intro__statement" id="intro-title">
                {p.intro.statement}
              </h2>
            </div>
            <div className="about-intro__body">
              {p.intro.paragraphs.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </div>
          </div>
        </section>

        <section
          className="home-section home-section--tinted section-space about-anchor"
          id="piliers"
          aria-labelledby="pillars-title"
        >
          <div className="page-container">
            <div className="section-head">
              <SectionHeading
                eyebrow={p.pillars.eyebrow}
                title={p.pillars.title}
                description={p.pillars.description}
                id="pillars-title"
              />
            </div>
            <ol className="pillar-grid">
              {p.pillars.items.map((pillar, index) => {
                const Icon = PILLAR_ICONS[index % PILLAR_ICONS.length];
                return (
                  <li className="pillar-card" key={pillar.title}>
                    <div className="pillar-card__top">
                      <span className="pillar-card__icon" aria-hidden="true">
                        <Icon size={24} strokeWidth={1.6} />
                      </span>
                      <span className="pillar-card__number" aria-hidden="true">
                        {deuxChiffres(index + 1)}
                      </span>
                    </div>
                    <h3>{pillar.title}</h3>
                    <p>{pillar.text}</p>
                  </li>
                );
              })}
            </ol>
          </div>
        </section>

        <section className="about-role section-space" aria-labelledby="role-title">
          <div className="about-role__grid page-container">
            <div>
              <span className="eyebrow">{p.role.eyebrow}</span>
              <h2 id="role-title">{p.role.title}</h2>
              <div className="about-role__text">
                {p.role.paragraphs.map((paragraph) => (
                  <p key={paragraph}>{paragraph}</p>
                ))}
              </div>
              <ul className="about-verbs" aria-label={p.role.verbsLabel}>
                {p.role.verbs.map((verb) => (
                  <li key={verb}>{verb}</li>
                ))}
              </ul>
            </div>
            <div className="about-flow-wrap">
              <p className="about-flow__label">{p.role.flowLabel}</p>
              <ol className="about-flow">
                {p.role.flow.map((step, index) => {
                  const Icon = FLOW_ICONS[index % FLOW_ICONS.length];
                  return (
                    <li className={index === 1 ? "is-centre" : undefined} key={step.title}>
                      <span className="about-flow__dot" aria-hidden="true">
                        <Icon size={20} strokeWidth={1.7} />
                      </span>
                      <strong>{step.title}</strong>
                      <span className="about-flow__text">{step.text}</span>
                    </li>
                  );
                })}
              </ol>
            </div>
          </div>
        </section>

        <section className="home-section section-space about-anchor" id="objectifs" aria-labelledby="objectives-title">
          <div className="page-container">
            <div className="section-head">
              <SectionHeading
                eyebrow={p.objectives.eyebrow}
                title={p.objectives.title}
                description={p.objectives.description}
                id="objectives-title"
              />
            </div>
            <ol className="objective-grid">
              {p.objectives.items.map((objective, index) => (
                <li className="objective" key={objective.title}>
                  <span className="objective__number" aria-hidden="true">
                    {deuxChiffres(index + 1)}
                  </span>
                  <h3>{objective.title}</h3>
                  <p>{objective.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section
          className="home-section home-section--tinted section-space about-anchor"
          id="missions"
          aria-labelledby="missions-title"
        >
          <div className="page-container">
            <div className="section-head">
              <SectionHeading
                eyebrow={p.missions.eyebrow}
                title={p.missions.title}
                description={p.missions.description}
                id="missions-title"
              />
            </div>
            <div className="mission-groups">
              {p.missions.groups.map((group, groupIndex) => {
                const Icon = MISSION_ICONS[groupIndex % MISSION_ICONS.length];
                return (
                  <article className="mission-group" key={group.title} aria-labelledby={`mission-group-${groupIndex}`}>
                    <div className="mission-group__head">
                      <span className="mission-group__icon" aria-hidden="true">
                        <Icon size={22} strokeWidth={1.7} />
                      </span>
                      <h3 id={`mission-group-${groupIndex}`}>{group.title}</h3>
                    </div>
                    <ol className="mission-list" start={debutGroupe[groupIndex] + 1}>
                      {group.items.map((mission, index) => (
                        <li key={mission}>
                          <span className="mission-list__number" aria-hidden="true">
                            {debutGroupe[groupIndex] + index + 1}
                          </span>
                          <span>{mission}</span>
                        </li>
                      ))}
                    </ol>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {centres.length > 0 ? (
          <section className="home-section section-space" aria-labelledby="centres-title">
            <div className="page-container">
              <div className="section-head">
                <SectionHeading
                  eyebrow={p.centres.eyebrow}
                  title={p.centres.title(centres.length)}
                  description={p.centres.description}
                  id="centres-title"
                />
                <Link className="text-link" to="/centres">
                  {p.centres.seeAll} <ArrowRight size={16} aria-hidden="true" />
                </Link>
              </div>
              <ul className="centre-tiles" aria-label={p.centres.listLabel}>
                {centres.map((c) => (
                  <li key={c.slug}>
                    <Link className="centre-tile" to={`/centres/${c.slug}`}>
                      <span lang="fr">
                        {c.acronyme && !c.nom.includes(c.acronyme) ? (
                          <span className="centre-tile__kicker">{c.acronyme}</span>
                        ) : null}
                        {c.nom}
                      </span>
                      <ArrowRight size={18} aria-hidden="true" />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        ) : null}

        <section className="closing-band" aria-labelledby="portal-title">
          <div className="closing-band__inner page-container">
            <div>
              <span className="eyebrow about-portal__eyebrow">{p.portal.eyebrow}</span>
              <h2 id="portal-title">{p.portal.title}</h2>
              <p>{p.portal.text}</p>
            </div>
            <div className="closing-band__actions">
              <Link className="button button--on-dark" to="/centres">
                {p.portal.exploreCentres} <ArrowRight size={17} aria-hidden="true" />
              </Link>
              <Link className="button button--ghost-dark" to="/actualites">
                {p.portal.seeNews}
              </Link>
            </div>
          </div>
        </section>
      </main>
    </SiteLayout>
  );
}
