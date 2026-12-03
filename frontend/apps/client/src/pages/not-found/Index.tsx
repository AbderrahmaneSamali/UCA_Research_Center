import { Link, useLocation } from "react-router-dom";
import { useEffect } from "react";
import { ArrowLeft } from "lucide-react";
import { SiteLayout } from "../../components/research/SiteChrome";
import { useLangue } from "../../lib/i18n";

const NotFound = () => {
  const location = useLocation();
  const { t } = useLangue();

  useEffect(() => {
    console.error(
      "404 Error: User attempted to access non-existent route:",
      location.pathname
    );
  }, [location.pathname]);

  return (
    <SiteLayout>
      <main className="not-found page-container" id="contenu">
        <span className="eyebrow">{t.notFound.eyebrow}</span>
        <h1>{t.notFound.title}</h1>
        <p>{t.notFound.text}</p>
        <Link className="button button--primary" to="/">
          <ArrowLeft size={16} aria-hidden="true" /> {t.notFound.back}
        </Link>
      </main>
    </SiteLayout>
  );
};

export default NotFound;
