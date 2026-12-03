import { useMemo, useState } from "react";
import { Search, X } from "lucide-react";
import { Link } from "react-router-dom";
import { CenterCard, SectionHeading } from "../../components/research/ResearchBlocks";
import { SiteLayout } from "../../components/research/SiteChrome";
import { usePublicCentres } from "../../hooks/usePublicData";


export default function CentersPage() {
  const [query, setQuery] = useState("");
  const { data, isLoading, error } = usePublicCentres();
  const centres = useMemo(() => data?.data ?? [], [data]);
  const quickTerms = useMemo(
    () => Array.from(new Set(centres.flatMap((c) => c.mots_cles))).slice(0, 4),
    [centres],
  );
  const normalizedQuery = query.trim().toLocaleLowerCase("fr");

  const filteredCenters = useMemo(
    () =>
      centres.filter((center) => {
        const searchableText = [
          center.nom,
          center.acronyme ?? "",
          center.descripteur ?? "",
          center.resume ?? "",
          ...center.mots_cles,
          ...(center.axes ?? []),
        ]
          .join(" ")
          .toLocaleLowerCase("fr");
        return searchableText.includes(normalizedQuery);
      }),
    [centres, normalizedQuery],
  );

  return (
    <SiteLayout>
      <main className="page-enter">
        <section className="interior-hero page-container">
          <nav className="breadcrumbs" aria-label="Fil d’Ariane">
            <Link to="/">Accueil</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">Les centres</span>
          </nav>
          <div className="interior-hero__body">
            <div>
              <span className="eyebrow eyebrow--with-rule">La recherche, en clair</span>
              <h1>Nos centres.<br /><em>Un champ des possibles.</em></h1>
            </div>
            <p>
              Explorez les centres thématiques de l’Université Cadi Ayyad et
              trouvez votre porte d’entrée dans la recherche.
            </p>
          </div>
          <div className="directory-search">
            <label className="directory-search__field">
              <Search size={19} aria-hidden="true" />
              <span className="sr-only">Rechercher un centre ou une thématique</span>
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.currentTarget.value)}
                placeholder="Rechercher un centre, un axe, un mot-clé…"
              />
              {query ? (
                <button
                  className="icon-button"
                  type="button"
                  aria-label="Effacer la recherche"
                  onClick={() => setQuery("")}
                >
                  <X size={17} aria-hidden="true" />
                </button>
              ) : null}
            </label>
            {quickTerms.length > 0 ? (
              <div className="quick-searches" role="group" aria-label="Suggestions de recherche">
                <span className="eyebrow">Explorer par thème</span>
                {quickTerms.map((term) => (
                  <button
                    className="quick-search"
                    type="button"
                    key={term}
                    aria-pressed={query === term}
                    onClick={() => setQuery(term)}
                  >
                    {term}
                  </button>
                ))}
              </div>
            ) : null}
          </div>
        </section>

        <section className="directory-section section-space page-container" aria-labelledby="directory-title">
          <div className="directory-section__heading">
            <SectionHeading
              eyebrow="Répertoire des centres"
              title="Choisir son point de vue."
              id="directory-title"
            />
            <p className="result-count" aria-live="polite">
              {filteredCenters.length}{" "}
              {filteredCenters.length === 1 ? "centre" : "centres"}
              {normalizedQuery ? " correspondant à votre recherche" : " à explorer"}
            </p>
          </div>

          {isLoading ? <p className="result-count" role="status">Chargement des centres…</p> : null}
          {error ? <p className="result-count" role="alert">Impossible de charger les centres : {(error as Error).message}</p> : null}
          {filteredCenters.length > 0 ? (
            <div className="center-card-grid center-card-grid--directory">
              {filteredCenters.map((center, index) => (
                <CenterCard
                  center={center}
                  index={String(index + 1).padStart(2, "0")}
                  key={center.slug}
                />
              ))}
            </div>
          ) : isLoading || error ? null : (
            <div className="empty-state" role="status">
              <span className="eyebrow">Aucun centre trouvé</span>
              <p>Essayez un autre terme, ou revenez à l’ensemble des centres.</p>
              <button className="button button--outline" onClick={() => setQuery("")} type="button">
                Afficher tous les centres
              </button>
            </div>
          )}
        </section>
      </main>
    </SiteLayout>
  );
}
