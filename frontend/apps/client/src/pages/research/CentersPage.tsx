import { useMemo, useState } from "react";
import { Search, X } from "lucide-react";
import { Link } from "react-router-dom";
import { CenterCard } from "../../components/research/ResearchBlocks";
import { SiteLayout } from "../../components/research/SiteChrome";
import { usePublicCentres } from "../../hooks/usePublicData";

export default function CentersPage() {
  const [query, setQuery] = useState("");
  const { data, isLoading, error } = usePublicCentres();
  const centres = useMemo(() => data?.data ?? [], [data]);
  const themes = useMemo(() => Array.from(new Set(centres.flatMap((c) => c.mots_cles))).slice(0, 6), [centres]);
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
          <nav className="breadcrumbs" aria-label="Fil d’Ariane">
            <Link to="/">Accueil</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">Les centres</span>
          </nav>
          <h1 className="page-title" id="directory-title">
            Les centres de recherche
          </h1>
          <p className="lead">
            Les centres thématiques de l’Université Cadi Ayyad. Recherchez par nom, par axe ou par mot-clé.
          </p>
        </section>

        <section className="page-container" aria-label="Rechercher un centre">
          <div className="toolbar">
            <label className="search-field">
              <Search size={19} aria-hidden="true" />
              <span className="sr-only">Rechercher un centre ou une thématique</span>
              <input
                type="search"
                name="recherche"
                autoComplete="off"
                spellCheck={false}
                value={query}
                onChange={(event) => setQuery(event.currentTarget.value)}
                placeholder="Nom, axe ou mot-clé…"
              />
              {query ? (
                <button className="icon-button" type="button" aria-label="Effacer la recherche" onClick={() => setQuery("")}>
                  <X size={17} aria-hidden="true" />
                </button>
              ) : null}
            </label>
            {themes.length > 0 ? (
              <div className="toolbar__row" role="group" aria-label="Thèmes">
                <span className="toolbar__label">Thèmes</span>
                {themes.map((term) => (
                  <button
                    className="filter-pill"
                    type="button"
                    key={term}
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
              Résultats
            </h2>
            <p className="result-count" aria-live="polite">
              {isLoading
                ? "Chargement des centres…"
                : `${count} ${count > 1 ? "centres" : "centre"}${normalizedQuery ? ` pour « ${query.trim()} »` : ""}`}
            </p>
          </div>

          {error ? (
            <p className="result-count" role="alert">
              Impossible de charger les centres : {(error as Error).message}. Rechargez la page pour réessayer.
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
              <h3>Aucun centre trouvé</h3>
              <p>Aucun centre ne correspond à « {query.trim()} ». Essayez un autre terme ou affichez tous les centres.</p>
              <button className="button button--secondary" onClick={() => setQuery("")} type="button">
                Afficher tous les centres
              </button>
            </div>
          )}
        </section>
      </main>
    </SiteLayout>
  );
}
