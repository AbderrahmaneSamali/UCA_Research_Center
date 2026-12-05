import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { getCentresToken, setCentresToken } from "@/lib/api";
import { toast } from "sonner";
import { authApi, type CurrentUser, type Role } from "@/lib/centres-api";
import {
  AVERTISSEMENT_MS,
  SESSION_EXPIREE,
  derniereActivite,
  noterActivite,
  oublierActivite,
  tempsRestant,
} from "@/lib/session";

const TOAST_SESSION = "session-expiree";
const TOAST_AVERTISSEMENT = "session-avertissement";
const MESSAGE_INACTIVITE = "Vous avez été déconnecté après 2 heures sans activité. Reconnectez-vous pour continuer.";
const MESSAGE_EXPIREE = "Votre session a expiré. Reconnectez-vous pour continuer.";
const MESSAGE_AVERTISSEMENT = "Sans activité de votre part, vous serez déconnecté dans 2 minutes.";

type AuthState = {
  user: CurrentUser | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<CurrentUser>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
};

const AuthContext = createContext<AuthState | null>(null);

export function CentresAuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [loading, setLoading] = useState(() => Boolean(getCentresToken()));

  const utilisateur = useRef(user);
  useEffect(() => {
    utilisateur.current = user;
  }, [user]);

  // Ends the session in this browser and says why. The token is revoked on
  // the server when it still answers.
  const expirer = useCallback(async (message: string) => {
    if (getCentresToken()) {
      try {
        await authApi.logout();
      } catch {
        // already refused by the server
      }
    }
    setCentresToken("");
    oublierActivite();
    setUser(null);
    toast.info(message, { id: TOAST_SESSION, duration: 10_000 });
  }, []);

  const refresh = useCallback(async () => {
    if (!getCentresToken()) {
      setUser(null);
      setLoading(false);
      return;
    }
    // A tab reopened after 2 hours away: the session is over.
    if (derniereActivite() && tempsRestant() === 0) {
      await expirer(MESSAGE_INACTIVITE);
      setLoading(false);
      return;
    }
    try {
      const { user: me } = await authApi.me();
      // A session opened before activity was recorded starts counting now.
      if (!derniereActivite()) noterActivite(Date.now(), true);
      setUser(me);
    } catch {
      setCentresToken("");
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, [expirer]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  // The server refused the token (idle too long, password changed, account
  // disabled…): leave the espace instead of showing errors.
  useEffect(() => {
    const surExpiration = () => {
      oublierActivite();
      if (utilisateur.current) toast.info(MESSAGE_EXPIREE, { id: TOAST_SESSION, duration: 10_000 });
      setUser(null);
    };
    window.addEventListener(SESSION_EXPIREE, surExpiration);
    return () => window.removeEventListener(SESSION_EXPIREE, surExpiration);
  }, []);

  // While signed in: any interaction counts as activity; after 2 hours
  // without any, the session ends, with a warning 2 minutes before.
  const connecte = user !== null;
  useEffect(() => {
    if (!connecte) return;
    let averti = false;
    const verifier = () => {
      const reste = tempsRestant();
      if (reste === 0) {
        void expirer(MESSAGE_INACTIVITE);
      } else if (reste <= AVERTISSEMENT_MS && !averti) {
        averti = true;
        toast.warning(MESSAGE_AVERTISSEMENT, { id: TOAST_AVERTISSEMENT, duration: Infinity });
      }
    };
    const actif = () => {
      // An activity after the deadline does not reopen the session.
      if (tempsRestant() === 0) return verifier();
      noterActivite();
      if (averti) {
        averti = false;
        noterActivite(Date.now(), true);
        toast.dismiss(TOAST_AVERTISSEMENT);
      }
    };
    const surVisibilite = () => {
      if (document.visibilityState === "visible") verifier();
    };
    const evenements = ["pointerdown", "pointermove", "keydown", "wheel", "touchstart"] as const;
    evenements.forEach((nom) => window.addEventListener(nom, actif, { passive: true }));
    document.addEventListener("visibilitychange", surVisibilite);
    const minuterie = window.setInterval(verifier, 20_000);
    return () => {
      evenements.forEach((nom) => window.removeEventListener(nom, actif));
      document.removeEventListener("visibilitychange", surVisibilite);
      window.clearInterval(minuterie);
      toast.dismiss(TOAST_AVERTISSEMENT);
    };
  }, [connecte, expirer]);

  const login = useCallback(async (email: string, password: string) => {
    const { token, user: me } = await authApi.login(email, password);
    setCentresToken(token);
    noterActivite(Date.now(), true);
    setUser(me);
    return me;
  }, []);

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } catch {
      // le jeton est peut-être déjà expiré
    }
    setCentresToken("");
    oublierActivite();
    setUser(null);
  }, []);

  const value = useMemo(() => ({ user, loading, login, logout, refresh }), [user, loading, login, logout, refresh]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useCentresAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useCentresAuth doit être utilisé dans <CentresAuthProvider>");
  return ctx;
}

/** Page d'accueil de l'espace selon le rôle. */
export function espaceHome(user: CurrentUser) {
  if (user.role === "admin") return "/admin";
  if (user.centres.length === 1) return `/espace-centre/${user.centres[0].id}`;
  return "/espace-centre";
}

export function RequireRole({ roles, children }: { roles: Role[]; children: ReactNode }) {
  const { user, loading } = useCentresAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center text-sm text-muted-foreground">
        Chargement…
      </div>
    );
  }

  if (!user) {
    return <Navigate replace to={`/connexion?redirect=${encodeURIComponent(location.pathname)}`} />;
  }

  if (!roles.includes(user.role)) {
    return <Navigate replace to={espaceHome(user)} />;
  }

  return <>{children}</>;
}
