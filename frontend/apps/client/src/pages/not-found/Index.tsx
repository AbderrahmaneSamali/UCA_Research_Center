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
      <main className="not-found page-container">
        <span className="eyebrow">Erreur 404</span>
        <h1>Cette page<br /><em>reste à trouver.</em></h1>
        <p>Le lien a peut-être changé. Repartez de l’accueil et poursuivez l’exploration.</p>
        <Link className="button button--primary" to="/">
          <ArrowLeft size={16} aria-hidden="true" /> Revenir à l’accueil
        </Link>
      </main>
    </SiteLayout>
  );
};

export default NotFound;
