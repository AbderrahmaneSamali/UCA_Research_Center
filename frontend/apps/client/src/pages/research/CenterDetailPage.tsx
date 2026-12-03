import { useEffect, type CSSProperties, type ReactNode } from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight, CalendarDays, ExternalLink, FileText } from "lucide-react";
import { Link, Navigate, useParams } from "react-router-dom";
import { SectionHeading } from "../../components/research/ResearchBlocks";
import { SiteLayout } from "../../components/research/SiteChrome";
import { usePublicCentre, usePublicCentres } from "../../hooks/usePublicData";
import { LaravelApiError } from "../../lib/api";
import { apiUrl } from "../../lib/api-base";
import {
  formatDate,
  nomComplet,
  paragraphes,
  TYPES_PARTENARIAT,
  type CentrePublic,
  type TypePartenariat,
} from "../../lib/centres-api";

const deux = (n: number) => String(n).padStart(2, "0");

function CenterStat({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="center-stat">
      <span className="center-stat__value">{value}</span>
      <span className="center-stat__label">{label}</span>
    </div>
  );
}

function DetailPanel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <article className="center-detail-panel">
      <h3>{title}</h3>
      {children}
    </article>
  );
}

function TextList({ items }: { items: string[] }) {
  return (
    <ul className="center-detail-list">
      {items.map((item, i) => (
        <li key={`${i}-${item}`}>{item}</li>
      ))}
    </ul>
  );
}

function Paragraphs({ text, fallback = "À renseigner." }: { text: string | null; fallback?: string }) {
  const ps = paragraphes(text);
  if (ps.length === 0) return <p className="center-muted-note">{fallback}</p>;
  return (
    <>
      {ps.map((p, i) => (
        <p key={i}>{p}</p>
      ))}
    </>
  );
}

function AxisCard({ axis, index }: { axis: CentrePublic["axes"][number]; index: number }) {
  return (
    <article className="center-axis-card">
      <div className="center-axis-card__topline">
        <span className="center-axis-card__number">{deux(index + 1)}</span>
        <span className="eyebrow">Axe de recherche</span>
      </div>
      <h3>{axis.intitule}</h3>
      {axis.objectifs.length > 0 ? (
        <div className="center-axis-card__detail">
          <span className="eyebrow">Objectifs</span>
          <TextList items={axis.objectifs} />
        </div>
      ) : null}
      {axis.problematiques.length > 0 ? (
        <div className="center-axis-card__detail center-axis-card__problem">
          <span className="eyebrow">Problématiques</span>
          <TextList items={axis.problematiques} />
        </div>
      ) : null}
      {axis.coordinateurs.length > 0 ? (
        <div className="center-axis-card__coordinators">
          <span className="eyebrow">Coordination</span>
          <span>{axis.coordinateurs.map(nomComplet).join(" · ")}</span>
        </div>
      ) : null}
      {axis.membres.length > 0 ? (
        <div className="center-axis-card__coordinators">
          <span className="eyebrow">Membres ({axis.membres.length})</span>
          <span>{axis.membres.join(" · ")}</span>
        </div>
      ) : null}
    </article>
  );
}

const sectionLinks = [
  { id: "presentation", label: "Présentation" },
  { id: "gouvernance", label: "Gouvernance" },
  { id: "projet", label: "Projet fédérateur" },
  { id: "axes", label: "Axes de recherche" },
  { id: "chercheurs", label: "Chercheurs" },
  { id: "doctorants", label: "Doctorants" },
  { id: "competences", label: "Compétences" },
  { id: "partenariat", label: "Partenariat" },
  { id: "production", label: "Production scientifique" },
  { id: "actualites", label: "Actualités" },
];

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
        <main className="page-enter page-container section-space">
          <p className="result-count">{error ? `Impossible de charger la fiche : ${(error as Error).message}` : "Chargement…"}</p>
        </main>
      </SiteLayout>
    );
  }

  const autres = (liste?.data ?? []).filter((c) => c.slug !== center.slug);
  return <SiteLayout><CenterDetailContent center={center} relatedCenter={autres[0]} /></SiteLayout>;
}

export function CenterDetailContent({ center, relatedCenter }: { center: CentrePublic; relatedCenter?: { slug: string; nom: string; acronyme: string | null } }) {
  const logo = center.logo;
  const logoColor = logo?.accent_actif && /^#[a-f0-9]{6}$/i.test(logo.couleur ?? "") ? logo.couleur : null;
  const identity = (
    <>
      {center.acronyme ? <span className="center-detail-acronym">{center.acronyme}</span> : null}
      <h1>{center.nom}</h1>
    </>
  );
  const stats = center.statistiques;
  const competences = [
    { titre: "Domaines d’expertise", items: center.competences.domaines_expertise },
    { titre: "Compétences scientifiques", items: center.competences.competences_scientifiques },
    { titre: "Savoir-faire", items: center.competences.savoir_faire },
    { titre: "Services et prestations", items: center.competences.services_prestations },
  ].filter((b) => b.items.length > 0);

  return (
      <main className="page-enter">
        <section className={`center-detail-hero page-container${logoColor ? " center-detail-hero--logo-accent" : ""}`}
          style={logoColor ? { "--centre-logo-color": logoColor } as CSSProperties : undefined}>
          <div className="breadcrumbs" aria-label="Fil d’Ariane">
            <Link to="/">Accueil</Link>
            <span aria-hidden="true">/</span>
            <Link to="/centres">Les centres</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">{center.acronyme ?? center.nom}</span>
          </div>
          <div className="center-detail-hero__grid">
            <div className="center-detail-hero__copy">
              <div className="center-detail-kicker">
                <span className="eyebrow">Centre thématique de recherche</span>
              </div>
              {logo ? (
                <div className="center-detail-identity">
                  <div className="center-detail-logo"><img src={apiUrl(logo.url)} alt="" /></div>
                  <div className="center-detail-identity__name">{identity}</div>
                </div>
              ) : identity}
              {center.resume ? <p>{center.resume}</p> : null}
              <div className="center-detail-stats" aria-label="Repères du centre">
                <CenterStat label="Chercheurs" value={stats.chercheurs} />
                <CenterStat label="Doctorants" value={stats.doctorants} />
                <CenterStat label="Axes" value={deux(stats.axes)} />
              </div>
              {center.descripteur ? (
                <div className="center-detail-hero__meta">
                  <span className={`accent-orb accent-orb--${center.accent}`} aria-hidden="true" />
                  {center.descripteur}
                </div>
              ) : null}
              <Link className="text-link" to="/centres">
                <ArrowLeft size={16} aria-hidden="true" /> Retour aux centres
              </Link>
            </div>
            <figure className={`center-cover center-cover--${center.accent}`}>
              <div className="center-cover__image">
                {center.image_url ? (
                  <img className="center-cover__photo" src={center.image_url} alt={center.image_alt ?? ""} />
                ) : (
                  <span className="center-cover__photo center-card__image--empty" aria-hidden="true" />
                )}
              </div>
              {center.descripteur ? (
                <figcaption>
                  <span>{center.descripteur}</span>
                  {center.publie_at ? <span>Mis à jour le {formatDate(center.publie_at)}</span> : null}
                </figcaption>
              ) : null}
            </figure>
          </div>
        </section>

        {center.video_intro && (
          <section className="page-container pb-10 sm:pb-14" aria-labelledby="video-intro-title">
            <div className="grid items-start gap-5 rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-4 sm:p-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,2.2fr)] lg:items-center">
              <div className="space-y-3">
                <h2 id="video-intro-title" className="font-heading text-2xl font-semibold text-[var(--ink)] sm:text-3xl">Le centre en vidéo</h2>
                {center.video_intro.transcription && (
                  <details className="text-sm">
                    <summary className="cursor-pointer font-medium underline underline-offset-4">Lire la transcription</summary>
                    <p className="mt-3 whitespace-pre-wrap break-words text-[var(--muted-ink)]">{center.video_intro.transcription}</p>
                  </details>
                )}
              </div>
              <video
                aria-labelledby="video-intro-title"
                className="aspect-video max-h-[65vh] w-full rounded-xl bg-black object-contain"
                src={apiUrl(center.video_intro.url)}
                controls
                playsInline
                preload="metadata"
              />
            </div>
          </section>
        )}

        <nav className="center-section-nav" aria-label="Rubriques de la fiche">
          <div className="page-container center-section-nav__inner">
            {sectionLinks.map((section) => (
              <a href={`#${section.id}`} key={section.id}>
                {section.label}
              </a>
            ))}
          </div>
        </nav>

        <section className="center-content-section page-container section-space" id="presentation" aria-labelledby="presentation-title">
          <SectionHeading eyebrow="Présentation du centre" title="Un cadre pour comprendre les enjeux." id="presentation-title" />
          <div className="center-content-grid">
            <DetailPanel title="Présentation">
              <Paragraphs text={center.presentation.presentation_breve} />
            </DetailPanel>
            <DetailPanel title="Domaine scientifique">
              <Paragraphs text={center.presentation.domaine_scientifique} />
            </DetailPanel>
            <DetailPanel title="Ambition scientifique">
              <Paragraphs text={center.presentation.ambition_scientifique} />
            </DetailPanel>
            <DetailPanel title="Valeur ajoutée">
              <Paragraphs text={center.presentation.valeur_ajoutee} />
            </DetailPanel>
            <DetailPanel title="Contribution à l’université et au territoire">
              <Paragraphs text={center.presentation.contribution_universite_territoire} />
            </DetailPanel>
            {center.mots_cles.length > 0 ? (
              <DetailPanel title="Mots-clés">
                <div className="center-card__keywords">
                  {center.mots_cles.map((m) => (
                    <span className="keyword-chip" key={m}>
                      {m}
                    </span>
                  ))}
                </div>
              </DetailPanel>
            ) : null}
          </div>
        </section>

        <section className="center-content-section center-content-section--tinted section-space" id="gouvernance" aria-labelledby="governance-title">
          <div className="page-container">
            <SectionHeading
              eyebrow="Gouvernance"
              title="Les personnes et la coordination."
              description="Coordinatrices et coordinateurs des axes scientifiques du centre."
              id="governance-title"
            />
            {center.gouvernance.length > 0 ? (
              <ul className="public-people-grid">
                {center.gouvernance.map((p, i) => (
                  <li key={i} className="public-person">
                    <strong>{nomComplet(p)}</strong>
                    <span>{[p.grade, p.etablissement].filter(Boolean).join(" · ")}</span>
                    {p.expertise ? <span>{p.expertise}</span> : null}
                    <small>{p.axe}</small>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="center-muted-note">La gouvernance du centre sera bientôt renseignée.</p>
            )}
          </div>
        </section>

        <section className="center-content-section page-container section-space" id="projet" aria-labelledby="federal-project-title">
          <SectionHeading eyebrow="Projet fédérateur" title="Relier les axes dans une ambition commune." id="federal-project-title" />
          <div className="federal-project-card">
            <span className="federal-project-card__mark" aria-hidden="true">
              01
            </span>
            <div>
              <Paragraphs text={center.projet_federateur} />
            </div>
          </div>
        </section>

        <section className="center-content-section center-content-section--tinted section-space" id="axes" aria-labelledby="axes-title">
          <div className="page-container">
            <SectionHeading
              eyebrow="Axes de recherche"
              title="Des questions structurantes."
              description="Objectifs, problématiques et coordination de chaque axe."
              id="axes-title"
            />
            <div className="center-axis-grid">
              {center.axes.map((axis, index) => (
                <AxisCard axis={axis} index={index} key={axis.id} />
              ))}
            </div>
          </div>
        </section>

        <section className="center-content-section page-container section-space" id="chercheurs" aria-labelledby="researchers-title">
          <SectionHeading
            eyebrow="Chercheurs"
            title="Les membres du centre."
            description={`${stats.chercheurs} membre${stats.chercheurs > 1 ? "s" : ""}${stats.chercheurs_permanents !== undefined ? `, dont ${stats.chercheurs_permanents} permanent${(stats.chercheurs_permanents ?? 0) > 1 ? "s" : ""}` : ""}.`}
            id="researchers-title"
          />
          {center.membres.length > 0 ? (
            <div className="center-researcher-grid" aria-label="Profils des chercheurs">
              {center.membres.map((m, i) => (
                <article className="center-researcher-card" key={i}>
                  <h3>{nomComplet(m)}</h3>
                  <p>
                    {[m.grade, m.etablissement].filter(Boolean).join(" · ")}
                    {m.laboratoire ? <><br />{m.laboratoire}</> : null}
                  </p>
                  <span>{m.statut === "associe" ? "Associé" : "Permanent"}</span>
                  {m.open_research_url ? (
                    <a href={m.open_research_url} target="_blank" rel="noreferrer" className="public-link">
                      Profil <ExternalLink size={12} aria-hidden="true" />
                    </a>
                  ) : null}
                </article>
              ))}
            </div>
          ) : (
            <p className="center-muted-note">La liste des membres sera bientôt publiée.</p>
          )}
        </section>

        <section className="center-content-section center-content-section--tinted section-space" id="doctorants" aria-labelledby="doctoral-title">
          <div className="page-container">
            <SectionHeading
              eyebrow="Doctorants"
              title="Parcours doctoraux."
              description={`${stats.doctorants} doctorant${stats.doctorants > 1 ? "s" : ""} rattaché${stats.doctorants > 1 ? "s" : ""} au centre.`}
              id="doctoral-title"
            />
            {center.doctorants.length > 0 ? (
              <div className="public-table-wrap">
                <table className="public-table">
                  <thead>
                    <tr>
                      <th>Doctorant·e</th>
                      <th>Sujet de thèse</th>
                      <th>Direction</th>
                      <th>Inscription</th>
                    </tr>
                  </thead>
                  <tbody>
                    {center.doctorants.map((d, i) => (
                      <tr key={i}>
                        <td>
                          <strong>{nomComplet(d)}</strong>
                          {d.laboratoire ? <small>{d.laboratoire}</small> : null}
                        </td>
                        <td>{d.sujet_these}</td>
                        <td>
                          {d.directeur_these}
                          {d.co_directeur_these ? <small>Co-direction : {d.co_directeur_these}</small> : null}
                        </td>
                        <td>
                          {d.annee_premiere_inscription ?? "—"}
                          <small>{d.etablissement_inscription}</small>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="center-muted-note">Aucun doctorant n’est encore renseigné.</p>
            )}
          </div>
        </section>

        {competences.length > 0 ? (
          <section className="center-content-section page-container section-space" id="competences" aria-labelledby="competencies-title">
            <SectionHeading eyebrow="Compétences et expertises" title="Méthodes, savoir-faire, services." id="competencies-title" />
            <div className="center-content-grid center-content-grid--four">
              {competences.map((b) => (
                <DetailPanel key={b.titre} title={b.titre}>
                  <TextList items={b.items} />
                </DetailPanel>
              ))}
            </div>
          </section>
        ) : null}

        <section className="center-content-section center-content-section--tinted section-space" id="partenariat" aria-labelledby="partnership-title">
          <div className="page-container">
            <SectionHeading eyebrow="Partenariat" title="Des liens académiques et de terrain." id="partnership-title" />
            <div className="center-content-grid center-content-grid--three">
              {(Object.keys(TYPES_PARTENARIAT) as TypePartenariat[]).map((type) => (
                <DetailPanel key={type} title={TYPES_PARTENARIAT[type]}>
                  {center.partenariats[type]?.length ? (
                    <TextList items={center.partenariats[type]} />
                  ) : (
                    <p className="center-muted-note">Non renseigné.</p>
                  )}
                </DetailPanel>
              ))}
            </div>
          </div>
        </section>

        <section className="center-content-section page-container section-space" id="production" aria-labelledby="production-title">
          <SectionHeading eyebrow="Production scientifique" title={center.rapport.titre || "Publications, projets et thèses."} id="production-title" />
          <div className="center-status-card center-status-card--wide">
            <div>
              <Paragraphs text={center.rapport.description} fallback="Le rapport d’activité sera bientôt disponible." />
              {center.rapport.fichier_url ? (
                <a className="text-link" href={center.rapport.fichier_url} target="_blank" rel="noreferrer">
                  <FileText size={16} aria-hidden="true" /> Télécharger le rapport (PDF)
                </a>
              ) : null}
            </div>
          </div>
        </section>

        <section className="center-content-section center-content-section--tinted section-space" id="actualites" aria-labelledby="center-news-title">
          <div className="page-container">
            <SectionHeading eyebrow="Actualités du centre" title="La recherche en partage." id="center-news-title" />
            {center.annonces.length > 0 ? (
              <div className="story-grid">
                {center.annonces.map((a) => (
                  <article className="story-card" key={a.id}>
                    <div className="story-card__content">
                      <div className="story-meta">
                        <span>{a.type_label}</span>
                        {a.date_evenement ? (
                          <span>
                            <CalendarDays size={12} aria-hidden="true" /> {formatDate(a.date_evenement)}
                          </span>
                        ) : null}
                      </div>
                      <h3>{a.titre}</h3>
                      {a.resume ? <p>{a.resume}</p> : null}
                      <div className="story-card__footer">
                        <span>{formatDate(a.publie_at)}</span>
                        <Link className="text-link" to={`/actualites?annonce=${a.slug}`}>
                          Lire <ArrowRight size={16} aria-hidden="true" />
                        </Link>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <p className="center-muted-note">Aucune actualité publiée pour le moment.</p>
            )}
            {center.annonces.length > 0 ? (
              <div className="section-action">
                <Link className="button button--outline" to={`/actualites?centre=${center.slug}`}>
                  Toutes les actualités du centre <ArrowRight size={16} aria-hidden="true" />
                </Link>
              </div>
            ) : null}
          </div>
        </section>

        {relatedCenter ? (
          <section className="related-center page-container">
            <div className="related-center__label">
              <span className="eyebrow">Continuer l’exploration</span>
              <span>Un autre regard, un autre terrain.</span>
            </div>
            <Link className="related-center__link" to={`/centres/${relatedCenter.slug}`}>
              <span>
                <small>{relatedCenter.acronyme}</small>
                {relatedCenter.nom}
              </span>
              <ArrowUpRight size={21} aria-hidden="true" />
            </Link>
            <Link className="text-link" to="/centres">
              Tous les centres <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </section>
        ) : null}
      </main>
  );
}
