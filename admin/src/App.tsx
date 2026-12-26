import { Navigate, Outlet, Route, Routes } from "react-router-dom";

import { LoaderCircle, RefreshCw } from "lucide-react";

import { useAuth } from "./hooks/useAuth";

import AdminLayout from "./components/layout/AdminLayout";

import Login from "./pages/Login/Login";
import Overview from "./pages/Overview/Overview";
import SiteEditor from "./pages/SiteEditor/SiteEditor";

import Projects from "./pages/Projects/Projects";
import ProjectEditor from "./pages/ProjectEditor/ProjectEditor";
import Categories from "./pages/Categories/Categories";

import MediaLibrary from "./pages/MediaLibrary/MediaLibrary";

function SessionBoundary() {
  const auth = useAuth();

  if (auth.isLoading) {
    return (
      <main className="session-screen" role="status">
        <span className="brand-wordmark">
          MONOLITH<span>.</span>
        </span>

        <LoaderCircle size={26} className="spinner" />

        <span className="technical-label">INITIALIZING WORKSPACE</span>
      </main>
    );
  }

  if (auth.isError) {
    return (
      <main className="session-screen" role="alert">
        <span className="brand-wordmark">
          MONOLITH<span>.</span>
        </span>

        <h2>Unable to connect to the server.</h2>

        <p className="muted-text">{auth.error?.message}</p>

        <button
          type="button"
          className="button button-primary"
          onClick={() => void auth.refresh()}
        >
          <RefreshCw size={16} />
          Retry connection
        </button>
      </main>
    );
  }

  return <Outlet />;
}

function ProtectedRoute() {
  const auth = useAuth();

  if (!auth.isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
}

export default function App() {
  return (
    <Routes>
      <Route element={<SessionBoundary />}>
        <Route path="/login" element={<Login />} />

        <Route element={<ProtectedRoute />}>
          <Route element={<AdminLayout />}>
            <Route index element={<Overview />} />

            <Route path="/projects" element={<Projects />} />

            <Route path="/projects/new" element={<ProjectEditor />} />

            <Route path="/projects/:id/edit" element={<ProjectEditor />} />

            <Route path="/categories" element={<Categories />} />

            <Route path="/media" element={<MediaLibrary />} />

            <Route path="/content/homepage" element={<SiteEditor section="homepage" />} />

            <Route path="/content/studio" element={<SiteEditor section="studio" />} />

            <Route path="/content/contact" element={<SiteEditor section="contact" />} />

            <Route path="/settings/navigation" element={<SiteEditor section="navigation" />} />

            <Route path="/settings/branding" element={<SiteEditor section="branding" />} />

            <Route path="/settings/footer" element={<SiteEditor section="footer" />} />

            <Route path="/settings/seo" element={<SiteEditor section="seo" />} />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Route>
      </Route>
    </Routes>
  );
}
