import { useEffect, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from "react";
import { ArrowRight, CalendarDays, ExternalLink, FileText, Info } from "lucide-react";
import { Link, Navigate, useParams } from "react-router-dom";
import { SectionHeading } from "../../components/research/ResearchBlocks";
import { BulletList, hasText, RichText } from "../../components/research/RichText";
import { casseNom, nomAffiche } from "../../components/research/format";
import { SiteLayout } from "../../components/research/SiteChrome";
import { usePublicCentre, usePublicCentres } from "../../hooks/usePublicData";
import { LaravelApiError } from "../../lib/api";
import { apiUrl } from "../../lib/api-base";
import {
  formatDate,
  TYPES_PARTENARIAT,
  type CentrePublic,
  type TypePartenariat,
} from "../../lib/centres-api";

const pluriel = (n: number, singulier: string, plurielForme = `${singulier}s`) =>
  `${n} ${n > 1 ? plurielForme : singulier}`;

/** Names longer than these get a smaller title so the hero stays balanced. */
const LONG_NAME = 60;
const VERY_LONG_NAME = 110;
/** Researchers shown before the "show all" control. */
const MEMBRES_VISIBLES = 12;

const PRESENTATION_FIELDS: { key: keyof CentrePublic["presentation"]; label: string }[] = [
  { key: "presentation_breve", label: "Présentation brève" },
  { key: "domaine_scientifique", label: "Domaine scientifique" },
  { key: "ambition_scientifique", label: "Ambition scientifique" },
  { key: "valeur_ajoutee", label: "Valeur ajoutée" },
  { key: "contribution_universite_territoire", label: "Contribution à l’université et au territoire" },
];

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
  return (
    <div className="center-empty-section" role="note">
      <Info size={18} aria-hidden="true" />
      <p>
        <strong>Rubrique non renseignée</strong>
        Elle n’apparaîtra pas sur la page publique tant qu’elle restera vide.
      </p>
    </div>
  );
}

function PersonCard({
  name,
  meta,
  details,
  axis,
  tag,
  link,
}: {
  name: string;
  meta?: string;
  details?: (string | null | undefined)[];
  axis?: string | null;
  tag?: string | null;
  link?: string | null;
}) {
  const lines = (details ?? []).filter((d): d is string => Boolean(d && d.trim()));
  return (
    <li className="person-card">
      <h3 className="person-card__name">{name}</h3>
      {meta ? <p className="person-card__meta">{meta}</p> : null}
      {lines.map((line) => (
        <p className="person-card__detail" key={line}>
          {line}
        </p>
      ))}
      {axis ? <p className="person-card__detail person-card__detail--axis">Axe : {axis}</p> : null}
      {tag || link ? (
        <div className="person-card__footer">
          {tag ? <span className="tag tag--accent">{tag}</span> : <span />}
          {link ? (
            <a className="person-card__link" href={link} target="_blank" rel="noopener noreferrer">
              Profil <ExternalLink size={13} aria-hidden="true" />
              <span className="sr-only"> de {name} (nouvel onglet)</span>
            </a>
          ) : null}
        </div>
      ) : null}
    </li>
  );
}

function AxisCard({ axis, index }: { axis: CentrePublic["axes"][number]; index: number }) {
  const blocks = [
    { label: "Objectifs", items: axis.objectifs },
    { label: "Problématiques", items: axis.problematiques },
  ].filter((b) => b.items.some((item) => item.trim()));
  const hasPeople = axis.coordinateurs.length > 0 || axis.membres.length > 0;

  return (
    <li className="axis-card">
      <div className="axis-card__header">
        <span className="axis-card__number">Axe {index + 1}</span>
        <h3>{axis.intitule}</h3>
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
              <span className="block-label">Coordination</span>
              <p className="axis-card__names">{axis.coordinateurs.map((c) => nomAffiche(c)).join(", ")}</p>
            </div>
          ) : null}
          {axis.membres.length > 0 ? (
            <div>
              <span className="block-label">Membres ({axis.membres.length})</span>
              <p className="axis-card__names">{axis.membres.map((m) => casseNom(m)).join(", ")}</p>
            </div>
          ) : null}
        </div>
      ) : null}
    </li>
  );
}

function MemberDirectory({ membres }: { membres: CentrePublic["membres"] }) {
  const [all, setAll] = useState(false);
  const visible = all ? membres : membres.slice(0, MEMBRES_VISIBLES);
  const hidden = membres.length - MEMBRES_VISIBLES;

  return (
    <>
      <ul className="person-grid" aria-label="Chercheurs du centre">
        {visible.map((m, i) => (
          <PersonCard
            key={`${i}-${m.nom}-${m.prenom}`}
            name={nomAffiche(m)}
            meta={[m.grade, m.etablissement].filter(Boolean).join(" · ")}
            details={[m.laboratoire]}
            axis={m.axe_principal}
            tag={m.statut === "associe" ? "Membre associé" : null}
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
            {all ? "Réduire la liste" : `Afficher les ${membres.length} chercheurs`}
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
  const { data, isLoading, error } = usePublicCentre(slug);
  const { data: liste } = usePublicCentres();
  const center = data?.data;

  useEffect(() => {
    if (center) {
      document.title = `${center.acronyme ? `${center.acronyme} — ` : ""}${center.nom} — Centres thématiques de recherche`;
      const meta = document.head.querySelector<HTMLMetaElement>('meta[name="description"]');
      if (meta && center.resume) meta.content = center.resume;
    }
  }, [center]);

  if (error instanceof LaravelApiError && error.status === 404) return <Navigate replace to="/centres" />;

  if (isLoading || !center) {
    return (
      <SiteLayout>
        <main className="page-container section-space" id="contenu">
          <p className="result-count" role={error ? "alert" : "status"}>
            {error ? `Impossible de charger la fiche : ${(error as Error).message}` : "Chargement de la fiche…"}
          </p>
        </main>
      </SiteLayout>
    );
  }

  const autres = (liste?.data ?? []).filter((c) => c.slug !== center.slug);
  return (
    <SiteLayout>
      <CenterDetailContent center={center} relatedCenter={autres[0]} />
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
  const navRef = useRef<HTMLElement>(null);
  const navInnerRef = useRef<HTMLDivElement>(null);
  const logo = center.logo;
  const logoColor = logo?.accent_actif && /^#[a-f0-9]{6}$/i.test(logo.couleur ?? "") ? logo.couleur : null;
  const stats = center.statistiques;
  const nameLength = center.nom.trim().length;

  const presentationRows = PRESENTATION_FIELDS.filter(({ key }) => hasText(center.presentation[key]));
  const competences = [
    { titre: "Domaines d’expertise", items: center.competences.domaines_expertise },
    { titre: "Compétences scientifiques", items: center.competences.competences_scientifiques },
    { titre: "Savoir-faire", items: center.competences.savoir_faire },
    { titre: "Services et prestations", items: center.competences.services_prestations },
  ].filter((b) => b.items.some((item) => item.trim()));
  const partenariats = (Object.keys(TYPES_PARTENARIAT) as TypePartenariat[])
    .map((type) => ({ type, titre: TYPES_PARTENARIAT[type], items: center.partenariats[type] ?? [] }))
    .filter((b) => b.items.some((item) => item.trim()));
  const rapportTitre = center.rapport.titre?.trim();
  const permanents = stats.chercheurs_permanents;

  const sections: SectionDef[] = [
    {
      id: "presentation",
      label: "Présentation",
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
              <h3>Mots-clés</h3>
              <ul className="chip-list" aria-label="Mots-clés">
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
      label: "Gouvernance",
      description: "Coordinatrices et coordinateurs des axes de recherche du centre.",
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
      label: "Projet fédérateur",
      empty: !hasText(center.projet_federateur),
      content: () => (
        <div className="center-lead">
          <RichText text={center.projet_federateur} variant="lead" />
        </div>
      ),
    },
    {
      id: "axes",
      label: "Axes de recherche",
      description:
        center.axes.length > 0
          ? `${pluriel(center.axes.length, "axe")} : objectifs, problématiques et coordination.`
          : undefined,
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
      label: "Chercheurs",
      description: `${pluriel(stats.chercheurs, "membre")}${
        permanents !== undefined && stats.chercheurs > 0
          ? `, dont ${pluriel(permanents, "permanent")}`
          : ""
      }.`,
      empty: center.membres.length === 0,
      content: () => <MemberDirectory membres={center.membres} />,
    },
    {
      id: "doctorants",
      label: "Doctorants",
      description: `${pluriel(stats.doctorants, "doctorant")} ${stats.doctorants > 1 ? "rattachés" : "rattaché"} au centre.`,
      empty: center.doctorants.length === 0,
      content: () => (
        <div className="data-table-wrap">
          <table className="data-table">
            <caption className="sr-only">Doctorants rattachés au centre</caption>
            <thead>
              <tr>
                <th scope="col">Doctorant·e</th>
                <th scope="col" className="data-table__wide">
                  Sujet de thèse
                </th>
                <th scope="col">Direction</th>
                <th scope="col">Inscription</th>
              </tr>
            </thead>
            <tbody>
              {center.doctorants.map((d, i) => (
                <tr key={`${i}-${d.nom}-${d.prenom}`}>
                  <td data-label="Doctorant·e">
                    <strong>{nomAffiche(d)}</strong>
                    {d.laboratoire ? <small>{d.laboratoire}</small> : null}
                  </td>
                  <td data-label="Sujet de thèse" className="data-table__wide">
                    {d.sujet_these}
                  </td>
                  <td data-label="Direction">
                    {d.directeur_these}
                    {d.co_directeur_these ? <small>Co-direction : {d.co_directeur_these}</small> : null}
                  </td>
                  <td data-label="Inscription">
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
      label: "Compétences",
      empty: competences.length === 0,
      content: () => (
        <div className="center-panel-grid">
          {competences.map((b) => (
            <article className="center-panel" key={b.titre}>
              <h3>{b.titre}</h3>
              <BulletList items={b.items} />
            </article>
          ))}
        </div>
      ),
    },
    {
      id: "partenariat",
      label: "Partenariats",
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
      label: "Production scientifique",
      empty: !hasText(center.rapport.description) && !center.rapport.fichier_url,
      content: () => (
        <article className="center-panel center-report">
          {rapportTitre && rapportTitre.toLocaleLowerCase("fr") !== "production scientifique" ? (
            <h3>{rapportTitre}</h3>
          ) : null}
          <RichText text={center.rapport.description} />
          {center.rapport.fichier_url ? (
            <div>
              <a className="button button--secondary" href={center.rapport.fichier_url} target="_blank" rel="noopener noreferrer">
                <FileText size={17} aria-hidden="true" /> Télécharger le rapport (PDF)
              </a>
            </div>
          ) : null}
        </article>
      ),
    },
    {
      id: "actualites",
      label: "Actualités",
      empty: center.annonces.length === 0,
      content: () => (
        <>
          <div className="story-grid">
            {center.annonces.map((a) => (
              <article className="story-card" key={a.id}>
                <div className="story-card__content">
                  <div className="story-meta">
                    <span>{a.type_label}</span>
                    {a.date_evenement ? (
                      <span>
                        <CalendarDays size={13} aria-hidden="true" /> {formatDate(a.date_evenement)}
                      </span>
                    ) : null}
                  </div>
                  <h3>{a.titre}</h3>
                  {a.resume ? <p>{a.resume}</p> : null}
                  <div className="story-card__footer">
                    <span>Publiée le {formatDate(a.publie_at)}</span>
                    <Link className="text-link" to={`/actualites?annonce=${a.slug}`}>
                      Lire <ArrowRight size={16} aria-hidden="true" />
                      <span className="sr-only"> : {a.titre}</span>
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
          <div className="section-action">
            <Link className="text-link" to={`/actualites?centre=${center.slug}`}>
              Toutes les actualités du centre <ArrowRight size={16} aria-hidden="true" />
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
    { value: stats.chercheurs, label: stats.chercheurs > 1 ? "chercheurs" : "chercheur" },
    { value: stats.doctorants, label: stats.doctorants > 1 ? "doctorants" : "doctorant" },
    { value: stats.axes, label: stats.axes > 1 ? "axes de recherche" : "axe de recherche" },
  ].filter((stat) => stat.value > 0);

  const identity = (
    <>
      {center.acronyme ? <span className="center-detail-acronym">{center.acronyme}</span> : null}
      <h1>{center.nom}</h1>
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
        aria-label="En-tête du centre"
      >
        <nav className="breadcrumbs" aria-label="Fil d’Ariane">
          <Link to="/">Accueil</Link>
          <span aria-hidden="true">/</span>
          <Link to="/centres">Les centres</Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page">{center.acronyme ?? center.nom}</span>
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
            {hasText(center.resume) ? <p className="lead center-detail-hero__lead">{center.resume}</p> : null}
            {heroStats.length > 0 ? (
              <ul className="center-detail-stats" aria-label="Le centre en chiffres">
                {heroStats.map((stat) => (
                  <CenterStat key={stat.label} label={stat.label} value={stat.value} />
                ))}
              </ul>
            ) : null}
            {center.descripteur || center.publie_at ? (
              <p className="center-detail-hero__meta">
                {center.descripteur ? <span>{center.descripteur}</span> : null}
                {center.publie_at ? <span>Fiche mise à jour le {formatDate(center.publie_at)}</span> : null}
              </p>
            ) : null}
          </div>
          <figure className="center-cover">
            <div className="center-cover__image">
              {center.image_url ? (
                <img className="center-cover__photo" src={center.image_url} alt={center.image_alt ?? ""} />
              ) : (
                <span className="center-cover__photo center-card__image--empty" aria-hidden="true" />
              )}
            </div>
          </figure>
        </div>
      </section>

      {center.video_intro ? (
        <section className="center-video page-container" aria-labelledby="video-intro-title">
          <div className="center-video__card">
            <div className="center-video__copy">
              <h2 id="video-intro-title">Le centre en vidéo</h2>
              {hasText(center.video_intro.transcription) ? (
                <details className="disclosure">
                  <summary>Lire la transcription</summary>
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

      {shown.length > 0 ? (
        <nav className="center-section-nav" aria-label="Rubriques de la fiche" ref={navRef}>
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
        <section className="related-center" aria-label="Autre centre">
          <div className="related-center__inner page-container">
            <Link className="related-center__link" to={`/centres/${relatedCenter.slug}`}>
              <small>Centre suivant</small>
              <span>
                {relatedCenter.nom}
                {relatedCenter.acronyme && !relatedCenter.nom.includes(relatedCenter.acronyme) ? ` (${relatedCenter.acronyme})` : ""}
                <ArrowRight size={22} aria-hidden="true" />
              </span>
            </Link>
            <Link className="text-link" to="/centres">
              Tous les centres <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
        </section>
      ) : null}
    </main>
  );
}
