import { Navigate, Outlet, Route, Routes } from "react-router-dom";

import { LoaderCircle, RefreshCw } from "lucide-react";

import { useAuth } from "./hooks/useAuth";

import AdminLayout from "./components/layout/AdminLayout";

import Login from "./pages/Login/Login";

import Overview from "./pages/Overview/Overview";

import Placeholder from "./pages/Placeholder/Placeholder";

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

            <Route
              path="/projects"
              element={
                <Placeholder
                  title="Projects"
                  description="Manage your architectural portfolio."
                />
              }
            />

            <Route
              path="/categories"
              element={
                <Placeholder
                  title="Categories"
                  description="Organize your project collections."
                />
              }
            />

            <Route
              path="/media"
              element={
                <Placeholder
                  title="Media library"
                  description="Manage website imagery and media assets."
                />
              }
            />

            <Route
              path="/content/homepage"
              element={
                <Placeholder
                  title="Homepage"
                  description="Edit the public website homepage."
                />
              }
            />

            <Route
              path="/content/studio"
              element={
                <Placeholder
                  title="Studio"
                  description="Manage studio information and philosophy."
                />
              }
            />

            <Route
              path="/content/contact"
              element={
                <Placeholder
                  title="Contact"
                  description="Manage contact information and social links."
                />
              }
            />

            <Route
              path="/settings/navigation"
              element={
                <Placeholder
                  title="Navigation"
                  description="Configure website navigation links."
                />
              }
            />

            <Route
              path="/settings/branding"
              element={
                <Placeholder
                  title="Branding"
                  description="Manage the MONOLITH visual identity."
                />
              }
            />

            <Route
              path="/settings/footer"
              element={
                <Placeholder
                  title="Footer"
                  description="Configure global footer content."
                />
              }
            />

            <Route
              path="/settings/seo"
              element={
                <Placeholder
                  title="SEO settings"
                  description="Manage search and social metadata."
                />
              }
            />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Route>
      </Route>
    </Routes>
  );
}
