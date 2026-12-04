import { useEffect, useState, type ReactNode } from "react";
import { Menu, X } from "lucide-react";
import { Link, NavLink, useLocation, useSearchParams } from "react-router-dom";
import { espaceHome, useCentresAuth } from "@/hooks/useCentresAuth";
import { useLangue, useLangueDocument, type Langue } from "@/lib/i18n";

const routeImages: Record<string, string> = {
  "/": "/assets/slots/home.hero.webp",
  "/presentation": "/assets/slots/centres.d2t-m.webp",
  "/centres": "/assets/slots/centres.intelligence-artificielle.webp",
  "/actualites": "/assets/slots/actualites.regards-croises.webp",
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
  const { t, langue } = useLangue();

  useEffect(() => {
    // Centre pages set their own title from the centre's name.
    if (pathname.startsWith("/centres/")) return;
    const meta =
      pathname === "/centres"
        ? t.meta.centres
        : pathname === "/actualites"
          ? t.meta.news
          : pathname === "/presentation"
            ? t.meta.about
            : t.meta.home;
    const image = routeImages[pathname] ?? routeImages["/"];
    document.title = meta.title;
    setMeta("name", "description", meta.description);
    setMeta("name", "robots", "index, follow");
    setMeta("property", "og:title", meta.title);
    setMeta("property", "og:description", meta.description);
    setMeta("property", "og:type", "website");
    setMeta("property", "og:locale", langue === "en" ? "en_GB" : "fr_FR");
    setMeta("property", "og:image", image);
    setMeta("name", "twitter:card", "summary_large_image");
    setMeta("name", "twitter:title", meta.title);
    setMeta("name", "twitter:description", meta.description);
    setMeta("name", "twitter:image", image);
  }, [pathname, t, langue]);

  return null;
}

const LANGUES: { code: Langue; nom: string }[] = [
  { code: "fr", nom: "Français" },
  { code: "en", nom: "English" },
];

/** FR | EN switch. Hidden on screens that exist in French only. */
export function LanguageSwitch() {
  const { langue, setLangue, modifiable, t } = useLangue();
  const [params, setParams] = useSearchParams();
  if (!modifiable) return null;

  const choisir = (code: Langue) => {
    setLangue(code);
    // A ?lang= left in the address would override the choice on reload.
    if (params.has("lang")) {
      const next = new URLSearchParams(params);
      next.delete("lang");
      setParams(next, { replace: true });
    }
  };

  return (
    <div className="lang-switch" role="group" aria-label={t.chrome.language}>
      {LANGUES.map(({ code, nom }) => (
        <button
          key={code}
          type="button"
          lang={code}
          aria-label={nom}
          aria-pressed={langue === code}
          onClick={() => choisir(code)}
        >
          {code.toUpperCase()}
        </button>
      ))}
    </div>
  );
}

function BrandWords() {
  const { t } = useLangue();
  return (
    <span className="brand-lockup__words">
      <span className="brand-lockup__name">{t.chrome.brand}</span>
      <span className="brand-lockup__descriptor">{t.chrome.place}</span>
    </span>
  );
}

export function SiteLayout({ children }: { children: ReactNode }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const { user } = useCentresAuth();
  const { t, langue } = useLangue();
  const location = useLocation();
  useLangueDocument(langue);

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  // Shown inside a preview pop-up: links stay inert so the preview never
  // wanders off, and Escape closes the pop-up like it does outside the frame.
  useEffect(() => {
    // Only our own pages frame this site (same origin), so frameElement is set.
    if (!window.frameElement) return;
    document.documentElement.classList.add("is-framed");
    const onClick = (event: MouseEvent) => {
      const anchor = (event.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!anchor) return;
      const href = anchor.getAttribute("href") ?? "";
      if (href.startsWith("#")) return;
      event.preventDefault();
      if (anchor.target === "_blank" || anchor.origin !== window.location.origin) {
        window.open(anchor.href, "_blank", "noopener,noreferrer");
      }
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !event.defaultPrevented) {
        window.parent.postMessage({ type: "uca:fermer-apercu" }, window.location.origin);
      }
    };
    document.addEventListener("click", onClick, true);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("click", onClick, true);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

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
        {t.chrome.skip}
      </a>
      <header className="site-header">
        <div className="site-header__inner">
          <Link className="brand-lockup" to="/" aria-label={t.chrome.brandHome}>
            <img
              className="brand-lockup__image"
              data-image-slot="brand.universite-cadi-ayyad"
              src="/assets/brand/uca-logo.png"
              alt={t.chrome.logoAlt}
            />
            <BrandWords />
          </Link>

          <button
            className="mobile-menu-toggle"
            type="button"
            aria-label={menuOpen ? t.chrome.closeMenu : t.chrome.openMenu}
            aria-expanded={menuOpen}
            aria-controls="primary-navigation"
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
          </button>

          <nav
            className={`primary-navigation${menuOpen ? " is-open" : ""}`}
            id="primary-navigation"
            aria-label={t.chrome.mainNav}
          >
            <NavLink
              to="/presentation"
              className={({ isActive }: { isActive: boolean }) =>
                `primary-navigation__link${isActive ? " is-active" : ""}`
              }
              onClick={() => setMenuOpen(false)}
            >
              {t.chrome.about}
            </NavLink>
            <NavLink
              to="/centres"
              className={({ isActive }: { isActive: boolean }) =>
                `primary-navigation__link${isActive ? " is-active" : ""}`
              }
              onClick={() => setMenuOpen(false)}
            >
              {t.chrome.centres}
            </NavLink>
            <NavLink
              to="/actualites"
              className={({ isActive }: { isActive: boolean }) =>
                `primary-navigation__link${isActive ? " is-active" : ""}`
              }
              onClick={() => setMenuOpen(false)}
            >
              {t.chrome.news}
            </NavLink>
            <LanguageSwitch />
            <Link
              className="button button--primary header-cta"
              to={user ? espaceHome(user) : "/connexion"}
              onClick={() => setMenuOpen(false)}
            >
              {user ? t.chrome.myArea : t.chrome.managersArea}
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
  const { t } = useLangue();
  return (
    <footer className="site-footer">
      <div className="site-footer__main page-container">
        <div className="site-footer__intro">
          <Link className="brand-lockup" to="/">
            <img
              className="brand-lockup__image"
              data-image-slot="brand.universite-cadi-ayyad"
              src="/assets/brand/uca-logo.png"
              alt={t.chrome.logoAlt}
            />
            <BrandWords />
          </Link>
          <p>{t.chrome.footerText}</p>
        </div>
        <nav className="site-footer__links" aria-label={t.chrome.siteMap}>
          <Link to="/">{t.chrome.home}</Link>
          <Link to="/presentation">{t.chrome.about}</Link>
          <Link to="/centres">{t.chrome.centres}</Link>
          <Link to="/actualites">{t.chrome.news}</Link>
          <Link to="/connexion">{t.chrome.managersArea}</Link>
        </nav>
      </div>
      <div className="site-footer__bottom page-container">
        <span>
          © {new Date().getFullYear()} {t.chrome.copyright}
        </span>
      </div>
    </footer>
  );
}
