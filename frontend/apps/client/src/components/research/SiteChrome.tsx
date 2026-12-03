import { useEffect, useState, type ReactNode } from "react";
import { Menu, X } from "lucide-react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { espaceHome, useCentresAuth } from "@/hooks/useCentresAuth";
import { usePublicCentres } from "@/hooks/usePublicData";

type RouteMeta = {
  title: string;
  description: string;
  image: string;
};

const routeMetadata: Record<string, RouteMeta> = {
  "/": {
    title: "Centres thématiques de recherche — Université Cadi Ayyad",
    description:
      "Explorer les centres thématiques de recherche, leurs domaines, leurs axes et leurs perspectives à Marrakech.",
    image: "/assets/slots/home.hero.webp",
  },
  "/centres": {
    title: "Les centres — Centres thématiques de recherche",
    description:
      "Parcourir les centres thématiques de recherche de l’Université Cadi Ayyad et consulter leurs fiches.",
    image: "/assets/slots/centres.intelligence-artificielle.webp",
  },
  "/actualites": {
    title: "Actualités — Centres thématiques de recherche",
    description:
      "Séminaires, conférences, appels à projets et actualités scientifiques des centres thématiques.",
    image: "/assets/slots/actualites.regards-croises.webp",
  },
};

function setMeta(attribute: "name" | "property", key: string, content: string) {
  let element = document.head.querySelector<HTMLMetaElement>(
    `meta[${attribute}="${key}"]`,
  );
  if (!element) {
    element = document.createElement("meta");
    element.setAttribute(attribute, key);
    document.head.appendChild(element);
  }
  element.content = content;
}

export function SiteMeta() {
  const { pathname } = useLocation();

  useEffect(() => {
    if (pathname.startsWith("/centres/")) return;
    const meta =
      routeMetadata[pathname] ??
      (pathname.startsWith("/centres/")
        ? routeMetadata["/centres"]
        : routeMetadata["/"]);
    document.title = meta.title;
    setMeta("name", "description", meta.description);
    setMeta("name", "robots", "index, follow");
    setMeta("property", "og:title", meta.title);
    setMeta("property", "og:description", meta.description);
    setMeta("property", "og:type", "website");
    setMeta("property", "og:image", meta.image);
    setMeta("name", "twitter:card", "summary_large_image");
    setMeta("name", "twitter:title", meta.title);
    setMeta("name", "twitter:description", meta.description);
    setMeta("name", "twitter:image", meta.image);
  }, [pathname]);

  return null;
}

export function SiteLayout({ children }: { children: ReactNode }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const { user } = useCentresAuth();
  const location = useLocation();

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  // The mobile menu covers the page: close it with Escape, freeze the page behind it.
  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = overflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  return (
    <div className="site-frame">
      <a className="skip-link" href="#contenu">
        Aller au contenu
      </a>
      <header className="site-header">
        <div className="site-header__inner">
          <Link
            className="brand-lockup"
            to="/"
            aria-label="Accueil — Centres thématiques de recherche"
          >
            <img
              className="brand-lockup__image"
              data-image-slot="brand.universite-cadi-ayyad"
              src="/assets/brand/uca-logo.png"
              alt="Université Cadi Ayyad, Marrakech"
            />
            <span className="brand-lockup__words">
              <span className="brand-lockup__name">Centres thématiques de recherche</span>
              <span className="brand-lockup__descriptor">Université Cadi Ayyad · Marrakech</span>
            </span>
          </Link>

          <button
            className="mobile-menu-toggle"
            type="button"
            aria-label={menuOpen ? "Fermer le menu" : "Ouvrir le menu"}
            aria-expanded={menuOpen}
            aria-controls="primary-navigation"
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
          </button>

          <nav
            className={`primary-navigation${menuOpen ? " is-open" : ""}`}
            id="primary-navigation"
            aria-label="Navigation principale"
          >
            <NavLink
              to="/centres"
              className={({ isActive }: { isActive: boolean }) =>
                `primary-navigation__link${isActive ? " is-active" : ""}`
              }
              onClick={() => setMenuOpen(false)}
            >
              Les centres
            </NavLink>
            <NavLink
              to="/actualites"
              className={({ isActive }: { isActive: boolean }) =>
                `primary-navigation__link${isActive ? " is-active" : ""}`
              }
              onClick={() => setMenuOpen(false)}
            >
              Actualités
            </NavLink>
            <Link
              className="button button--primary header-cta"
              to={user ? espaceHome(user) : "/connexion"}
              onClick={() => setMenuOpen(false)}
            >
              {user ? "Mon espace" : "Espace responsables"}
            </Link>
          </nav>
        </div>
      </header>
      {children}
      <SiteFooter />
    </div>
  );
}

function SiteFooter() {
  const { data } = usePublicCentres();
  const centres = data?.data ?? [];

  return (
    <footer className="site-footer">
      <div className="site-footer__main page-container">
        <div className="site-footer__intro">
          <Link className="brand-lockup" to="/">
            <img
              className="brand-lockup__image"
              data-image-slot="brand.universite-cadi-ayyad"
              src="/assets/brand/uca-logo.png"
              alt="Université Cadi Ayyad, Marrakech"
            />
            <span className="brand-lockup__words">
              <span className="brand-lockup__name">Centres thématiques de recherche</span>
              <span className="brand-lockup__descriptor">Université Cadi Ayyad · Marrakech</span>
            </span>
          </Link>
          <p>Le portail des centres thématiques de recherche : fiches des centres, équipes, axes et actualités.</p>
        </div>
        <nav className="site-footer__links" aria-label="Plan du site">
          <Link to="/centres">Les centres</Link>
          {centres.slice(0, 5).map((centre) => (
            <Link key={centre.slug} to={`/centres/${centre.slug}`}>
              {centre.acronyme || centre.nom}
            </Link>
          ))}
          <Link to="/actualites">Actualités</Link>
          <Link to="/connexion">Espace responsables</Link>
        </nav>
      </div>
      <div className="site-footer__bottom page-container">
        <span>© {new Date().getFullYear()} Université Cadi Ayyad, Marrakech</span>
      </div>
    </footer>
  );
}
