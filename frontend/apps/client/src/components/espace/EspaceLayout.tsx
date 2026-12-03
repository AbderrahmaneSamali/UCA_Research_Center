import type { MouseEvent, ReactNode } from "react";
import { ExternalLink, LayoutDashboard, Link2, LogOut, Megaphone, School, UserRound, Users } from "lucide-react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useCentresAuth } from "@/hooks/useCentresAuth";
import { useLangueDocument } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const navAdmin = [
  { to: "/admin", label: "Tableau de bord", icon: LayoutDashboard, end: true },
  { to: "/admin/centres", label: "Centres", icon: School },
  { to: "/admin/comptes", label: "Comptes", icon: Users },
  { to: "/admin/annonces", label: "Annonces", icon: Megaphone },
  { to: "/admin/liens", label: "Liens", icon: Link2 },
];

export function EspaceLayout({ children, beforeLeave }: { children: ReactNode; beforeLeave?: () => Promise<boolean> }) {
  const { user, logout } = useCentresAuth();
  const navigate = useNavigate();
  const follow = (event: MouseEvent<HTMLAnchorElement>, to: string) => {
    if (!beforeLeave || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    void beforeLeave().then((ok) => { if (ok) navigate(to); });
  };

  // An administrator who also manages centres gets the same link as a manager.
  const mesCentres =
    user && user.centres.length > 0
      ? [{ to: "/espace-centre", label: user.centres.length > 1 ? "Mes centres" : "Mon centre", icon: School, end: false }]
      : [];
  const nav =
    user?.role === "admin"
      ? [...navAdmin, ...mesCentres]
      : mesCentres.length > 0
        ? mesCentres
        : [{ to: "/espace-centre", label: "Mon centre", icon: School, end: false }];

  // The managers' area exists in French only, whatever the public site shows.
  useLangueDocument("fr");

  return (
    <div className="min-h-screen bg-[var(--paper)]">
      <header className="sticky top-0 z-30 border-b border-[var(--line)] bg-[var(--surface)]/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3 sm:px-6">
          <Link to="/" onClick={(event) => follow(event, "/")} className="flex items-center gap-3">
            <img src="/assets/brand/uca-logo.png" alt="Université Cadi Ayyad" className="h-9 w-auto" />
            <span className="hidden flex-col leading-tight md:flex">
              <span className="text-sm font-semibold text-[var(--ink)]">Centres thématiques</span>
              <span className="text-xs text-muted-foreground">
                {user?.role === "admin" ? "Administration" : "Espace responsables"}
              </span>
            </span>
          </Link>
          <nav className="order-3 flex w-full gap-1 overflow-x-auto md:order-none md:w-auto" aria-label="Navigation de l’espace">
            {nav.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={(event) => follow(event, item.to)}
                end={item.end}
                className={({ isActive }: { isActive: boolean }) =>
                  cn(
                    "inline-flex items-center gap-2 whitespace-nowrap rounded-md px-3 py-2 text-sm transition",
                    isActive ? "bg-[var(--secondary)] font-medium text-[var(--ink)]" : "text-muted-foreground hover:bg-muted",
                  )
                }
              >
                <item.icon className="size-4" /> {item.label}
              </NavLink>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <Button asChild variant="ghost" size="sm">
              <Link to="/" target="_blank">
                <ExternalLink /> <span className="hidden sm:inline">Voir le site</span>
                <span className="sr-only">(nouvel onglet)</span>
              </Link>
            </Button>
            <Button asChild variant="ghost" size="sm" className="h-auto py-1.5">
              <NavLink
                to="/mon-compte"
                onClick={(event) => follow(event, "/mon-compte")}
                aria-label={`Mon compte : ${user?.name ?? ""}`}
                className={({ isActive }: { isActive: boolean }) => cn(isActive && "bg-[var(--secondary)]")}
              >
                <UserRound />
                <span className="hidden text-left text-xs leading-tight lg:block">
                  <span className="block font-medium text-[var(--ink)]">{user?.name}</span>
                  <span className="font-normal text-muted-foreground">Mon compte</span>
                </span>
              </NavLink>
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={async () => {
                if (beforeLeave && !(await beforeLeave())) return;
                await logout();
                navigate("/connexion");
              }}
            >
              <LogOut /> <span className="hidden sm:inline">Se déconnecter</span>
            </Button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">{children}</main>
    </div>
  );
}

export function PageTitle({ title, subtitle, actions }: { title: ReactNode; subtitle?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="font-heading text-2xl font-medium text-[var(--ink)]">{title}</h1>
        {subtitle ? <div className="mt-1 text-sm text-muted-foreground">{subtitle}</div> : null}
      </div>
      {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
    </div>
  );
}
