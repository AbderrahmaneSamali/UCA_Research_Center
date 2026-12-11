import { useEffect, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from "react";
import { ArrowRight, CalendarDays, ExternalLink, FileText, Info } from "lucide-react";
import { Link, Navigate, useParams } from "react-router-dom";
import { CentreIllustration } from "../../components/research/CentreIllustration";
import { SectionHeading } from "../../components/research/ResearchBlocks";
import { BulletList, hasText, RichText } from "../../components/research/RichText";
import {
  casseNom,
  initialesDirecteur,
  nomAffiche,
  nomCourt,
  nomDirecteur,
  suivant,
} from "../../components/research/format";
import { SiteLayout } from "../../components/research/SiteChrome";
import { usePublicCentre, usePublicCentres } from "../../hooks/usePublicData";
import { LaravelApiError } from "../../lib/api";
import { apiUrl } from "../../lib/api-base";
import {
  formatDate,
  TYPES_PARTENARIAT,
  type CentrePublic,
  type Directeur,
  type TypePartenariat,
} from "../../lib/centres-api";
import { useLangue } from "../../lib/i18n";

/** Names longer than these get a smaller title so the hero stays balanced. */
const LONG_NAME = 60;
const VERY_LONG_NAME = 110;
/** Researchers shown before the "show all" control. */
const MEMBRES_VISIBLES = 12;

/** Presentation fields in reading order; labels come from the dictionary. */
const PRESENTATION_FIELDS = [
  "presentation_breve",
  "domaine_scientifique",
  "ambition_scientifique",
  "valeur_ajoutee",
  "contribution_universite_territoire",
] as const satisfies readonly (keyof CentrePublic["presentation"])[];

const COMPETENCES = [
  "domaines_expertise",
  "competences_scientifiques",
  "savoir_faire",
  "services_prestations",
] as const satisfies readonly (keyof CentrePublic["competences"])[];

type Mode = "public" | "preview";

type SectionDef = {
  id: string;
  label: string;
  description?: string;
  empty: boolean;
  content: () => ReactNode;
};

function CenterStat({ label, value }: { label: string; value: number }) {
  return (
    <li className="center-stat">
      <span className="center-stat__value">{value}</span>
      <span className="center-stat__label">{label}</span>
    </li>
  );
}

function EmptySection() {
  const { t } = useLangue();
  return (
    <div className="center-empty-section" role="note">
      <Info size={18} aria-hidden="true" />
      <p>
        <strong>{t.centre.emptyTitle}</strong>
        {t.centre.emptyText}
      </p>
    </div>
  );
}

/** The people who lead the centre, at the top of its page, with the photo the centre sent. */
function CentreDirection({ personnes, photo }: { personnes: Directeur[]; photo?: string | null }) {
  const { t } = useLangue();
  return (
    <section className="center-direction" aria-labelledby="direction-title">
      <h2 className="center-direction__label" id="direction-title">
        {t.centre.direction}
      </h2>
      <ul className="center-direction__list">
        {personnes.map((p, index) => (
          <li className="center-direction__person" key={`${p.prenom ?? ""} ${p.nom}`}>
            {photo && index === 0 ? (
              <img className="center-direction__photo" src={apiUrl(photo)} alt="" />
            ) : (
              <span className="center-direction__monogram" aria-hidden="true">
                {initialesDirecteur(p)}
              </span>
            )}
            <span className="center-direction__identity">
              <span className="center-direction__name" lang="fr">
                {nomDirecteur(p)}
              </span>
              {p.etablissement ? (
                <span className="center-direction__meta" lang="fr">
                  {p.etablissement}
                </span>
              ) : null}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** A person's round photo, or their initials when the centre sent none. The photo is a stored file (/storage/…), not an API route. */
function Avatar({ prenom, nom, photo, size }: { prenom: string; nom: string; photo?: string | null; size: "md" | "sm" }) {
  return photo ? (
    <img className={`person-avatar person-avatar--${size}`} src={photo} alt="" loading="lazy" />
  ) : (
    <span className={`person-avatar person-avatar--${size} person-avatar--initials`} aria-hidden="true">
      {initialesDirecteur({ prenom, nom })}
    </span>
  );
}

function PersonCard({
  name,
  person,
  meta,
  details,
  axis,
  tag,
  link,
}: {
  name: string;
  /** With a person, the card opens with their photo or initials. */
  person?: { prenom: string; nom: string; photo_url?: string | null };
  meta?: string;
  details?: (string | null | undefined)[];
  axis?: string | null;
  tag?: string | null;
  link?: string | null;
}) {
  const { t } = useLangue();
  const lines = (details ?? []).filter((d): d is string => Boolean(d && d.trim()));
  return (
    <li className={person ? "person-card person-card--with-avatar" : "person-card"}>
      <div className="person-card__head">
        {person ? <Avatar prenom={person.prenom} nom={person.nom} photo={person.photo_url} size="md" /> : null}
        <div className="person-card__identity">
          <h3 className="person-card__name" lang="fr">
            {name}
          </h3>
          {meta ? (
            <p className="person-card__meta" lang="fr">
              {meta}
            </p>
          ) : null}
        </div>
      </div>
      {lines.map((line) => (
        <p className="person-card__detail" key={line} lang="fr">
          {line}
        </p>
      ))}
      {axis ? (
        <p className="person-card__detail person-card__detail--axis">
          {t.centre.areaPrefix}
          <span lang="fr">{axis}</span>
        </p>
      ) : null}
      {tag || link ? (
        <div className="person-card__footer">
          {tag ? <span className="tag tag--accent">{tag}</span> : <span />}
          {link ? (
            <a className="person-card__link" href={link} target="_blank" rel="noopener noreferrer">
              {t.centre.openResearch} <ExternalLink size={13} aria-hidden="true" />
              <span className="sr-only">{t.centre.profileOf(name)}</span>
            </a>
          ) : null}
        </div>
      ) : null}
    </li>
  );
}

function AxisCard({ axis, index }: { axis: CentrePublic["axes"][number]; index: number }) {
  const { t } = useLangue();
  const blocks = [
    { label: t.centre.objectives, items: axis.objectifs },
    { label: t.centre.questions, items: axis.problematiques },
  ].filter((b) => b.items.some((item) => item.trim()));
  const hasPeople = axis.coordinateurs.length > 0 || axis.membres.length > 0;

  return (
    <li className="axis-card">
      <div className="axis-card__header">
        <span className="axis-card__number">{t.centre.areaNumber(index + 1)}</span>
        <h3 lang="fr">{axis.intitule}</h3>
      </div>
      {blocks.length > 0 ? (
        <div className={`axis-card__body${blocks.length === 1 ? " axis-card__body--single" : ""}`}>
          {blocks.map((block) => (
            <div className="axis-card__block" key={block.label}>
              <span className="block-label">{block.label}</span>
              <BulletList items={block.items} />
            </div>
          ))}
        </div>
      ) : null}
      {hasPeople ? (
        <div className="axis-card__people">
          {axis.coordinateurs.length > 0 ? (
            <div>
              <span className="block-label">{t.centre.coordination}</span>
              <p className="axis-card__names" lang="fr">{axis.coordinateurs.map((c) => nomAffiche(c)).join(", ")}</p>
            </div>
          ) : null}
          {axis.membres.length > 0 ? (
            <div>
              <span className="block-label">{t.centre.researchersIn(axis.membres.length)}</span>
              <p className="axis-card__names" lang="fr">{axis.membres.map((m) => casseNom(m)).join(", ")}</p>
            </div>
          ) : null}
        </div>
      ) : null}
    </li>
  );
}

function MemberDirectory({ membres }: { membres: CentrePublic["membres"] }) {
  const { t } = useLangue();
  const [all, setAll] = useState(false);
  const visible = all ? membres : membres.slice(0, MEMBRES_VISIBLES);
  const hidden = membres.length - MEMBRES_VISIBLES;

  return (
    <>
      <ul className="person-grid" aria-label={t.centre.researchersList}>
        {visible.map((m, i) => (
          <PersonCard
            key={`${i}-${m.nom}-${m.prenom}`}
            name={nomAffiche(m)}
            person={m}
            meta={[m.grade, m.etablissement].filter(Boolean).join(" · ")}
            details={[m.laboratoire]}
            axis={m.axe_principal}
            tag={m.statut === "associe" ? t.centre.associate : null}
            link={m.open_research_url}
          />
        ))}
      </ul>
      {hidden > 0 ? (
        <div className="list-more">
          <button
            className="button button--secondary"
            type="button"
            aria-expanded={all}
            onClick={() => {
              if (all) document.getElementById("chercheurs")?.scrollIntoView({ block: "start" });
              setAll((value) => !value);
            }}
          >
            {all ? t.centre.showFewer : t.centre.showAllResearchers(membres.length)}
          </button>
        </div>
      ) : null}
    </>
  );
}

/** Highlights the section currently under the sticky navigation. */
function useActiveSection(ids: string[], navRef: RefObject<HTMLElement | null>) {
  const [active, setActive] = useState<string | null>(null);
  const key = ids.join("|");

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const offset = (navRef.current?.getBoundingClientRect().bottom ?? 0) + 24;
      let current: string | null = null;
      for (const id of key.split("|")) {
        const element = document.getElementById(id);
        if (element && element.getBoundingClientRect().top <= offset) current = id;
      }
      setActive(current);
    };
    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [key, navRef]);

  return active;
}

export default function CenterDetailPage() {
  const { slug } = useParams();
  const { t } = useLangue();
  const { data, isLoading, error } = usePublicCentre(slug);
  const { data: liste } = usePublicCentres();
  const center = data?.data;

  useEffect(() => {
    if (center) {
      document.title = `${center.acronyme ? `${center.acronyme} — ` : ""}${center.nom} — ${t.meta.centreSuffix}`;
      const meta = document.head.querySelector<HTMLMetaElement>('meta[name="description"]');
      if (meta && center.resume) meta.content = center.resume;
    }
  }, [center, t]);

  if (error instanceof LaravelApiError && error.status === 404) return <Navigate replace to="/centres" />;

  if (isLoading || !center) {
    return (
      <SiteLayout>
        <main className="page-container section-space" id="contenu">
          <p className="result-count" role={error ? "alert" : "status"}>
            {error ? t.centre.loadError((error as Error).message) : t.centre.loading}
          </p>
        </main>
      </SiteLayout>
    );
  }

  // The next centre in the directory's own order, wrapping round to the first.
  const centreSuivant = suivant(liste?.data ?? [], (c) => c.slug === center.slug);
  return (
    <SiteLayout>
      <CenterDetailContent center={center} relatedCenter={centreSuivant} />
    </SiteLayout>
  );
}

export function CenterDetailContent({
  center,
  relatedCenter,
  mode = "public",
}: {
  center: CentrePublic;
  relatedCenter?: { slug: string; nom: string; acronyme: string | null };
  mode?: Mode;
}) {
  const { t } = useLangue();
  const navRef = useRef<HTMLElement>(null);
  const navInnerRef = useRef<HTMLDivElement>(null);
  const logo = center.logo;
  const logoColor = logo?.accent_actif && /^#[a-f0-9]{6}$/i.test(logo.couleur ?? "") ? logo.couleur : null;
  const stats = center.statistiques;
  const nameLength = center.nom.trim().length;

  const presentationRows = PRESENTATION_FIELDS.filter((key) => hasText(center.presentation[key])).map((key) => ({
    key,
    label: t.centre.presentationFields[key],
  }));
  const competences = COMPETENCES.map((key) => ({
    key,
    titre: t.centre.competences[key],
    items: center.competences[key],
  })).filter((b) => b.items.some((item) => item.trim()));
  const partenariats = (Object.keys(TYPES_PARTENARIAT) as TypePartenariat[])
    .map((type) => ({ type, titre: t.centre.partnerships[type], items: center.partenariats[type] ?? [] }))
    .filter((b) => b.items.some((item) => item.trim()));
  const rapportTitre = center.rapport.titre?.trim();
  const permanents = stats.chercheurs_permanents;

  const sections: SectionDef[] = [
    {
      id: "presentation",
      label: t.centre.sections.presentation,
      empty: presentationRows.length === 0 && center.mots_cles.length === 0,
      content: () => (
        <div className="center-article">
          {presentationRows.map(({ key, label }) => (
            <article className="center-article__row" key={key}>
              <h3>{label}</h3>
              <RichText text={center.presentation[key]} />
            </article>
          ))}
          {center.mots_cles.length > 0 ? (
            <div className="center-article__row">
              <h3>{t.centre.keywords}</h3>
              <ul className="chip-list" aria-label={t.centre.keywords} lang="fr">
                {center.mots_cles.map((m) => (
                  <li className="keyword-chip" key={m}>
                    {m}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      ),
    },
    {
      id: "gouvernance",
      label: t.centre.sections.gouvernance,
      description: t.centre.governanceDescription,
      empty: center.gouvernance.length === 0,
      content: () => (
        <ul className="person-grid">
          {center.gouvernance.map((p, i) => (
            <PersonCard
              key={`${i}-${p.nom}-${p.prenom}`}
              name={nomAffiche(p)}
              meta={[p.grade, p.etablissement].filter(Boolean).join(" · ")}
              details={[p.expertise]}
              axis={p.axe}
            />
          ))}
        </ul>
      ),
    },
    {
      id: "projet",
      label: t.centre.sections.projet,
      empty: !hasText(center.projet_federateur),
      content: () => (
        <div className="center-lead">
          <RichText text={center.projet_federateur} variant="lead" />
        </div>
      ),
    },
    {
      id: "axes",
      label: t.centre.sections.axes,
      description: center.axes.length > 0 ? t.centre.areasDescription(center.axes.length) : undefined,
      empty: center.axes.length === 0,
      content: () => (
        <ol className="axis-stack">
          {center.axes.map((axis, index) => (
            <AxisCard axis={axis} index={index} key={axis.id} />
          ))}
        </ol>
      ),
    },
    {
      id: "chercheurs",
      label: t.centre.sections.chercheurs,
      description: t.centre.researchersDescription(stats.chercheurs, permanents),
      empty: center.membres.length === 0,
      content: () => <MemberDirectory membres={center.membres} />,
    },
    {
      id: "doctorants",
      label: t.centre.sections.doctorants,
      description: t.centre.doctoralDescription(stats.doctorants),
      empty: center.doctorants.length === 0,
      content: () => (
        <div className="data-table-wrap">
          <table className="data-table">
            <caption className="sr-only">{t.centre.doctoralCaption}</caption>
            <thead>
              <tr>
                <th scope="col">{t.centre.doctoralStudent}</th>
                <th scope="col" className="data-table__wide">
                  {t.centre.thesis}
                </th>
                <th scope="col">{t.centre.supervision}</th>
                <th scope="col">{t.centre.enrolment}</th>
              </tr>
            </thead>
            <tbody lang="fr">
              {center.doctorants.map((d, i) => (
                <tr key={`${i}-${d.nom}-${d.prenom}`}>
                  <td data-label={t.centre.doctoralStudent}>
                    <div className="doctoral-person">
                      <Avatar prenom={d.prenom} nom={d.nom} photo={d.photo_url} size="sm" />
                      <div>
                        <strong>{nomAffiche(d)}</strong>
                        {d.laboratoire ? <small>{d.laboratoire}</small> : null}
                      </div>
                    </div>
                  </td>
                  <td data-label={t.centre.thesis} className="data-table__wide">
                    {d.sujet_these || "—"}
                  </td>
                  <td data-label={t.centre.supervision}>
                    {d.directeur_these || (d.co_directeur_these ? null : "—")}
                    {d.co_directeur_these ? <small>{t.centre.coSupervision(d.co_directeur_these)}</small> : null}
                  </td>
                  <td data-label={t.centre.enrolment}>
                    {d.annee_premiere_inscription ?? "—"}
                    {d.etablissement_inscription ? <small>{d.etablissement_inscription}</small> : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ),
    },
    {
      id: "competences",
      label: t.centre.sections.competences,
      empty: competences.length === 0,
      content: () => (
        <div className="center-panel-grid">
          {competences.map((b) => (
            <article className="center-panel" key={b.key}>
              <h3>{b.titre}</h3>
              <BulletList items={b.items} />
            </article>
          ))}
        </div>
      ),
    },
    {
      id: "partenariat",
      label: t.centre.sections.partenariat,
      empty: partenariats.length === 0,
      content: () => (
        <div className={`center-panel-grid${partenariats.length === 3 ? " center-panel-grid--three" : ""}`}>
          {partenariats.map((b) => (
            <article className="center-panel" key={b.type}>
              <h3>
                {b.titre}
                <span className="center-panel__count">{b.items.length}</span>
              </h3>
              <BulletList items={b.items} />
            </article>
          ))}
        </div>
      ),
    },
    {
      id: "production",
      label: t.centre.sections.production,
      empty: !hasText(center.rapport.description) && !center.rapport.fichier_url,
      content: () => (
        <article className="center-panel center-report">
          {rapportTitre && rapportTitre.toLocaleLowerCase("fr") !== "production scientifique" ? (
            <h3 lang="fr">{rapportTitre}</h3>
          ) : null}
          <RichText text={center.rapport.description} />
          {center.rapport.fichier_url ? (
            <div>
              <a className="button button--secondary" href={center.rapport.fichier_url} target="_blank" rel="noopener noreferrer">
                <FileText size={17} aria-hidden="true" /> {t.centre.downloadReport}
              </a>
            </div>
          ) : null}
        </article>
      ),
    },
    {
      id: "actualites",
      label: t.centre.sections.actualites,
      empty: center.annonces.length === 0,
      content: () => (
        <>
          <div className="story-grid">
            {center.annonces.map((a) => (
              <article className="story-card" key={a.id}>
                <div className="story-card__content">
                  <div className="story-meta">
                    <span>{t.announcement.types[a.type] ?? a.type_label}</span>
                    {a.date_evenement ? (
                      <span>
                        <CalendarDays size={13} aria-hidden="true" /> {formatDate(a.date_evenement, false, t.locale)}
                      </span>
                    ) : null}
                  </div>
                  <h3 lang="fr">{a.titre}</h3>
                  {a.resume ? <p lang="fr">{a.resume}</p> : null}
                  <div className="story-card__footer">
                    <span>{t.announcement.publishedOn(formatDate(a.publie_at, false, t.locale))}</span>
                    <Link className="text-link" to={`/actualites?annonce=${a.slug}`}>
                      {t.announcement.read} <ArrowRight size={16} aria-hidden="true" />
                      <span className="sr-only">
                        {t.chrome.colon}
                        <span lang="fr">{a.titre}</span>
                      </span>
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
          <div className="section-action">
            <Link className="text-link" to={`/actualites?centre=${center.slug}`}>
              {t.centre.allCentreNews} <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
        </>
      ),
    },
  ];

  // Public visitors only see sections with content; the private preview
  // keeps every section so managers can spot what is missing.
  const shown = mode === "preview" ? sections : sections.filter((s) => !s.empty);
  const active = useActiveSection(
    shown.map((s) => s.id),
    navRef,
  );

  // Keep the highlighted link visible inside the horizontally scrolling nav.
  useEffect(() => {
    const container = navInnerRef.current;
    if (!container || !active) return;
    const link = container.querySelector<HTMLAnchorElement>(`a[href="#${active}"]`);
    if (!link) return;
    const left = link.offsetLeft - container.offsetLeft;
    const right = left + link.offsetWidth;
    if (left < container.scrollLeft || right > container.scrollLeft + container.clientWidth) {
      container.scrollTo({ left: Math.max(0, left - 24), behavior: "smooth" });
    }
  }, [active]);

  const heroStats = [
    { value: stats.chercheurs, label: t.words.researcher(stats.chercheurs) },
    { value: stats.doctorants, label: t.words.doctoral(stats.doctorants) },
    { value: stats.axes, label: t.words.area(stats.axes) },
  ].filter((stat) => stat.value > 0);

  const identity = (
    <>
      {center.acronyme ? (
        <span className="center-detail-acronym" lang="fr">
          {center.acronyme}
        </span>
      ) : null}
      <h1 lang="fr">{center.nom}</h1>
    </>
  );

  return (
    <main id="contenu">
      <section
        className={[
          "center-detail-hero page-container",
          logoColor ? "center-detail-hero--logo-accent" : "",
          nameLength > LONG_NAME ? "center-detail-hero--long-name" : "",
          nameLength > VERY_LONG_NAME ? "center-detail-hero--very-long-name" : "",
        ]
          .filter(Boolean)
          .join(" ")}
        style={logoColor ? ({ "--centre-logo-color": logoColor } as CSSProperties) : undefined}
        aria-label={t.centre.header}
      >
        <nav className="breadcrumbs" aria-label={t.chrome.breadcrumb}>
          <Link to="/">{t.chrome.home}</Link>
          <span aria-hidden="true">/</span>
          <Link to="/centres">{t.chrome.centres}</Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page" lang="fr">
            {nomCourt(center)}
          </span>
        </nav>
        <div className="center-detail-hero__grid">
          <div className="center-detail-hero__copy">
            {logo ? (
              <div className="center-detail-identity">
                <div className="center-detail-logo">
                  <img src={apiUrl(logo.url)} alt="" />
                </div>
                <div className="center-detail-identity__name">{identity}</div>
              </div>
            ) : (
              identity
            )}
            {hasText(center.resume) ? (
              <p className="lead center-detail-hero__lead" lang="fr">
                {center.resume}
              </p>
            ) : null}
            {center.direction && center.direction.length > 0 ? <CentreDirection personnes={center.direction} photo={center.portrait_direction?.url} /> : null}
            {heroStats.length > 0 ? (
              <ul className="center-detail-stats" aria-label={t.centre.figures}>
                {heroStats.map((stat) => (
                  <CenterStat key={stat.label} label={stat.label} value={stat.value} />
                ))}
              </ul>
            ) : null}
            {center.descripteur || center.publie_at ? (
              <p className="center-detail-hero__meta">
                {center.descripteur ? <span lang="fr">{center.descripteur}</span> : null}
                {center.publie_at ? <span>{t.centre.updatedOn(formatDate(center.publie_at, false, t.locale))}</span> : null}
              </p>
            ) : null}
          </div>
          <figure className="center-cover">
            <div className="center-cover__image">
              {center.image_url ? (
                <img className="center-cover__photo" src={center.image_url} alt={center.image_alt ?? ""} />
              ) : (
                <CentreIllustration centre={center} />
              )}
            </div>
          </figure>
        </div>
      </section>

      {center.video_intro ? (
        <section className="center-video page-container" aria-labelledby="video-intro-title">
          <div className="center-video__card">
            <div className="center-video__copy">
              <h2 id="video-intro-title">{t.centre.video}</h2>
              {hasText(center.video_intro.transcription) ? (
                <details className="disclosure">
                  <summary>{t.centre.transcript}</summary>
                  <div className="disclosure__body">
                    <RichText text={center.video_intro.transcription} variant="compact" />
                  </div>
                </details>
              ) : null}
            </div>
            <video
              aria-labelledby="video-intro-title"
              className="center-video__player"
              src={apiUrl(center.video_intro.url)}
              controls
              playsInline
              preload="metadata"
            />
          </div>
        </section>
      ) : null}

      {shown.length === 0 && !center.video_intro ? (
        <section className="center-pending page-container" aria-labelledby="fiche-en-preparation">
          <div className="center-empty-section" role="note">
            <Info size={18} aria-hidden="true" />
            <p>
              <strong id="fiche-en-preparation">{t.centre.pendingTitle}</strong>
              {t.centre.pendingText}
            </p>
          </div>
        </section>
      ) : null}

      {shown.length > 0 ? (
        <nav className="center-section-nav" aria-label={t.centre.sectionsNav} ref={navRef}>
          <div className="page-container center-section-nav__inner" ref={navInnerRef}>
            {shown.map((section) => (
              <a href={`#${section.id}`} key={section.id} aria-current={active === section.id ? "true" : undefined}>
                {section.label}
              </a>
            ))}
          </div>
        </nav>
      ) : null}

      {shown.map((section, index) => {
        const titleId = `${section.id}-title`;
        return (
          <section
            className={`center-content-section section-space${index % 2 === 1 ? " center-content-section--tinted" : ""}`}
            id={section.id}
            aria-labelledby={titleId}
            key={section.id}
          >
            <div className="page-container">
              <SectionHeading
                title={section.label}
                description={section.empty ? undefined : section.description}
                id={titleId}
              />
              {section.empty ? <EmptySection /> : section.content()}
            </div>
          </section>
        );
      })}

      {relatedCenter ? (
        <section className="related-center" aria-label={t.centre.next}>
          <div className="related-center__inner page-container">
            <Link className="related-center__link" to={`/centres/${relatedCenter.slug}`}>
              <small>{t.centre.next}</small>
              <span lang="fr">
                {relatedCenter.nom}
                {relatedCenter.acronyme && !relatedCenter.nom.includes(relatedCenter.acronyme) ? ` (${relatedCenter.acronyme})` : ""}
                <ArrowRight size={22} aria-hidden="true" />
              </span>
            </Link>
            <Link className="text-link" to="/centres">
              {t.centre.allCentres} <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
        </section>
      ) : null}
    </main>
  );
}
