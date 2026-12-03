import { useMemo, useState } from "react";
import { Search, X } from "lucide-react";
import { Link } from "react-router-dom";
import { themesFrequents } from "../../components/research/format";
import { CenterCard } from "../../components/research/ResearchBlocks";
import { SiteLayout } from "../../components/research/SiteChrome";
import { usePublicCentres } from "../../hooks/usePublicData";
import { useLangue } from "../../lib/i18n";

export default function CentersPage() {
  const [query, setQuery] = useState("");
  const { t } = useLangue();
  const { data, isLoading, error } = usePublicCentres();
  const centres = useMemo(() => data?.data ?? [], [data]);
  const themes = useMemo(() => themesFrequents(centres.map((c) => c.mots_cles), 6), [centres]);
  const normalizedQuery = query.trim().toLocaleLowerCase("fr");

  const filteredCenters = useMemo(
    () =>
      centres.filter((center) =>
        [center.nom, center.acronyme ?? "", center.descripteur ?? "", center.resume ?? "", ...center.mots_cles, ...(center.axes ?? [])]
          .join(" ")
          .toLocaleLowerCase("fr")
          .includes(normalizedQuery),
      ),
    [centres, normalizedQuery],
  );

  const count = filteredCenters.length;

  return (
    <SiteLayout>
      <main id="contenu">
        <section className="page-hero page-container" aria-labelledby="directory-title">
          <nav className="breadcrumbs" aria-label={t.chrome.breadcrumb}>
            <Link to="/">{t.chrome.home}</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">{t.chrome.centres}</span>
          </nav>
          <h1 className="page-title" id="directory-title">
            {t.centres.title}
          </h1>
          <p className="lead">{t.centres.lead}</p>
        </section>

        <section className="page-container" aria-label={t.centres.searchRegion}>
          <div className="toolbar">
            <label className="search-field">
              <Search size={19} aria-hidden="true" />
              <span className="sr-only">{t.centres.searchLabel}</span>
              <input
                type="search"
                name="recherche"
                autoComplete="off"
                spellCheck={false}
                value={query}
                onChange={(event) => setQuery(event.currentTarget.value)}
                placeholder={t.centres.searchPlaceholder}
              />
              {query ? (
                <button className="icon-button" type="button" aria-label={t.centres.clearSearch} onClick={() => setQuery("")}>
                  <X size={17} aria-hidden="true" />
                </button>
              ) : null}
            </label>
            {themes.length > 0 ? (
              <div className="toolbar__row" role="group" aria-label={t.centres.themes}>
                <span className="toolbar__label">{t.centres.themes}</span>
                {themes.map((term) => (
                  <button
                    className="filter-pill"
                    type="button"
                    key={term}
                    lang="fr"
                    aria-pressed={query === term}
                    onClick={() => setQuery(query === term ? "" : term)}
                  >
                    {term}
                  </button>
                ))}
              </div>
            ) : null}
          </div>
        </section>

        <section className="page-container listing-section" aria-labelledby="results-title">
          <div className="listing-head">
            <h2 className="sr-only" id="results-title">
              {t.centres.results}
            </h2>
            <p className="result-count" aria-live="polite">
              {isLoading
                ? t.centres.loading
                : `${t.counts.centres(count)}${normalizedQuery ? t.centres.resultFor(query.trim()) : ""}`}
            </p>
          </div>

          {error ? (
            <p className="result-count" role="alert">
              {t.centres.loadError((error as Error).message)}
            </p>
          ) : null}
          {count > 0 ? (
            <div className="center-card-grid">
              {filteredCenters.map((center) => (
                <CenterCard center={center} key={center.slug} />
              ))}
            </div>
          ) : isLoading || error ? null : (
            <div className="empty-state" role="status">
              <h3>{t.centres.emptyTitle}</h3>
              <p>{t.centres.emptyText(query.trim())}</p>
              <button className="button button--secondary" onClick={() => setQuery("")} type="button">
                {t.centres.showAll}
              </button>
            </div>
          )}
        </section>
      </main>
    </SiteLayout>
  );
}
