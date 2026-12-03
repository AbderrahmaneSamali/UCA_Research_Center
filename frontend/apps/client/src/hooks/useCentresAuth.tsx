import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { getCentresToken, setCentresToken } from "@/lib/api";
import { authApi, type CurrentUser, type Role } from "@/lib/centres-api";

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

  const refresh = useCallback(async () => {
    if (!getCentresToken()) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const { user: me } = await authApi.me();
      setUser(me);
    } catch {
      setCentresToken("");
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const login = useCallback(async (email: string, password: string) => {
    const { token, user: me } = await authApi.login(email, password);
    setCentresToken(token);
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
