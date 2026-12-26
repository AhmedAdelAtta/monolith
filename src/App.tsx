import { Link, Route, Routes } from "react-router-dom";

import PublicContentProvider from "./content/PublicContentProvider";
import MainLayout from "./components/layout/MainLayout";
import SmoothScrollProvider from "./providers/SmoothScrollProvider";

import Home from "./pages/Home/Home";
import Projects from "./pages/Projects/Projects";
import ProjectDetails from "./pages/ProjectDetails/ProjectDetails";
import Studio from "./pages/Studio/Studio";
import Contact from "./pages/Contact/Contact";

function NotFound() {
  return (
    <section className="container section-spacing">
      <p className="technical-label">Error / 404</p>

      <h1 className="display-heading">Lost space.</h1>

      <Link to="/">Return to homepage</Link>
    </section>
  );
}

export default function App() {
  return (
    <PublicContentProvider>
      <SmoothScrollProvider>
        <Routes>
          <Route element={<MainLayout />}>
            <Route index element={<Home />} />
            <Route path="projects" element={<Projects />} />
            <Route path="projects/:slug" element={<ProjectDetails />} />
            <Route path="studio" element={<Studio />} />
            <Route path="contact" element={<Contact />} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </SmoothScrollProvider>
    </PublicContentProvider>
  );
}
