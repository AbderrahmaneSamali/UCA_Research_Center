import { Link, useLocation } from "react-router-dom";
import { useEffect } from "react";
import { ArrowLeft } from "lucide-react";
import { SiteLayout } from "../../components/research/SiteChrome";

const NotFound = () => {
  const location = useLocation();

  useEffect(() => {
    console.error(
      "404 Error: User attempted to access non-existent route:",
      location.pathname
    );
  }, [location.pathname]);

  return (
    <SiteLayout>
      <main className="not-found page-container" id="contenu">
        <span className="eyebrow">Erreur 404</span>
        <h1>Page introuvable</h1>
        <p>Cette adresse ne correspond à aucune page. Le lien a peut-être changé : repartez de l’accueil ou de la liste des centres.</p>
        <Link className="button button--primary" to="/">
          <ArrowLeft size={16} aria-hidden="true" /> Revenir à l’accueil
        </Link>
      </main>
    </SiteLayout>
  );
};

export default NotFound;
