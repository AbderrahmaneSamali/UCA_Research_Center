import {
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
import { Link } from "react-router-dom";
import type { CentreResume } from "../../lib/centres-api";
import { useLangue } from "../../lib/i18n";
import { SectionHeading } from "./ResearchBlocks";

const PILLAR_ICONS: LucideIcon[] = [Network, Globe, Handshake, Landmark];
const FLOW_ICONS: LucideIcon[] = [FlaskConical, Orbit, Users];
const MISSION_ICONS: LucideIcon[] = [Layers, Lightbulb, Globe];

const deuxChiffres = (n: number) => String(n).padStart(2, "0");

/**
 * What the thematic research centres are: the statement, the four pillars,
 * their role, eight objectives and thirteen missions. Shown on the home
 * page; /presentation#… addresses land here.
 */
export function PresentationSections() {
  const { t } = useLangue();
  const p = t.presentation;
  // Missions are numbered 1 to 13 across the three groups.
  const debutGroupe = p.missions.groups.map((_, index) =>
    p.missions.groups.slice(0, index).reduce((total, group) => total + group.items.length, 0),
  );

  return (
    <>
      <section className="about-intro section-space about-anchor" id="presentation" aria-labelledby="intro-title">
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

      <section className="home-section home-section--tinted section-space about-anchor" id="piliers" aria-labelledby="pillars-title">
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
    </>
  );
}

/**
 * The published centres, one tile each, leading to their page. Closes the
 * home page; tinted when the section above it is not.
 */
export function CentresTiles({ centres, tinted }: { centres: CentreResume[]; tinted: boolean }) {
  const { t } = useLangue();
  const p = t.presentation;
  if (centres.length === 0) return null;

  return (
    <section
      className={`home-section${tinted ? " home-section--tinted" : ""} section-space about-anchor`}
      id="centres"
      aria-labelledby="centres-title"
    >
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
  );
}
