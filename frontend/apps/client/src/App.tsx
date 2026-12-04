import { lazy, Suspense } from "react";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Navigate, Routes, Route } from "react-router-dom";
import { SiteMeta } from "./components/research/SiteChrome";
import { CentresAuthProvider, RequireRole } from "./hooks/useCentresAuth";
import { LangueProvider } from "./lib/i18n";
import CenterDetailPage from "./pages/research/CenterDetailPage";
import CentersPage from "./pages/research/CentersPage";
import HomePage from "./pages/research/HomePage";
import NewsPage from "./pages/research/NewsPage";
import PresentationPage from "./pages/research/PresentationPage";
import NotFound from "./pages/not-found/Index";
import LoginPage from "./pages/compte/LoginPage";
import ForgotPasswordPage from "./pages/compte/ForgotPasswordPage";
import SetPasswordPage from "./pages/compte/SetPasswordPage";
import MesCentresPage from "./pages/espace/MesCentresPage";
import MonComptePage from "./pages/espace/MonComptePage";
import AdminDashboardPage from "./pages/admin/AdminDashboardPage";
import AdminCentresPage from "./pages/admin/AdminCentresPage";
import AdminCentreDetailPage from "./pages/admin/AdminCentreDetailPage";
import AdminComptesPage from "./pages/admin/AdminComptesPage";
import AdminAnnoncesPage from "./pages/admin/AdminAnnoncesPage";
import AdminLiensPage from "./pages/admin/AdminLiensPage";

const CentreEditorPage = lazy(() => import("./pages/espace/CentreEditorPage"));
const ApercuDossierPage = lazy(() => import("./pages/espace/ApercuDossierPage"));

const queryClient = new QueryClient({
  defaultOptions: { queries: { refetchOnWindowFocus: false, retry: 1 } },
});

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Sonner richColors position="top-right" />
      <LangueProvider>
      <CentresAuthProvider>
        <BrowserRouter>
          <SiteMeta />
          <Routes>
            {/* Site public */}
            <Route path="/" element={<HomePage />} />
            <Route path="/presentation" element={<PresentationPage />} />
            {/* Address of the page on the previous site */}
            <Route path="/objectifs" element={<Navigate to="/presentation#objectifs" replace />} />
            <Route path="/centres" element={<CentersPage />} />
            <Route path="/centres/:slug" element={<CenterDetailPage />} />
            <Route path="/actualites" element={<NewsPage />} />

            {/* Compte */}
            <Route path="/connexion" element={<LoginPage />} />
            <Route path="/mot-de-passe-oublie" element={<ForgotPasswordPage />} />
            <Route path="/creer-mot-de-passe" element={<SetPasswordPage mode="invitation" />} />
            <Route path="/reinitialiser-mot-de-passe" element={<SetPasswordPage mode="reinitialisation" />} />

            {/* Espace responsable (l'admin y accède aussi pour modifier une fiche) */}
            <Route
              path="/espace-centre"
              element={
                <RequireRole roles={["responsable", "admin"]}>
                  <MesCentresPage />
                </RequireRole>
              }
            />
            <Route
              path="/espace-centre/:id"
              element={
                <RequireRole roles={["responsable", "admin"]}>
                  <Suspense fallback={<p role="status" className="p-6">Chargement de la fiche…</p>}><CentreEditorPage /></Suspense>
                </RequireRole>
              }
            />
            <Route
              path="/mon-compte"
              element={
                <RequireRole roles={["responsable", "admin"]}>
                  <MonComptePage />
                </RequireRole>
              }
            />
            <Route path="/espace-centre/:id/apercu" element={
              <RequireRole roles={["responsable", "admin"]}>
                <Suspense fallback={<p role="status" className="p-6">Chargement de l’aperçu…</p>}><ApercuDossierPage /></Suspense>
              </RequireRole>
            } />

            {/* Administration */}
            <Route path="/admin" element={<RequireRole roles={["admin"]}><AdminDashboardPage /></RequireRole>} />
            <Route path="/admin/centres" element={<RequireRole roles={["admin"]}><AdminCentresPage /></RequireRole>} />
            <Route path="/admin/centres/:id" element={<RequireRole roles={["admin"]}><AdminCentreDetailPage /></RequireRole>} />
            <Route path="/admin/comptes" element={<RequireRole roles={["admin"]}><AdminComptesPage /></RequireRole>} />
            <Route path="/admin/annonces" element={<RequireRole roles={["admin"]}><AdminAnnoncesPage /></RequireRole>} />
            <Route path="/admin/liens" element={<RequireRole roles={["admin"]}><AdminLiensPage /></RequireRole>} />

            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </CentresAuthProvider>
      </LangueProvider>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
