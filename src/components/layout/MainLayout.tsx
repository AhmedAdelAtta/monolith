import { useCallback, useState } from "react";
import { Outlet } from "react-router-dom";
import Header from "../navigation/Header/Header";
import Preloader from "../animations/Preloader/Preloader";

export interface LayoutContext {
  ready: boolean;
}

export default function MainLayout() {
  const [ready, setReady] = useState(false);

  const handlePreloaderComplete = useCallback(() => {
    setReady(true);
  }, []);

  return (
    <>
      {!ready && <Preloader onComplete={handlePreloaderComplete} />}

      <div inert={!ready}>
        <a href="#main-content" className="skip-link">
          Skip to content
        </a>

        <Header />

        <main id="main-content">
          <Outlet context={{ ready }} />
        </main>

        <footer
          className="container technical-label"
          style={{
            paddingBlock: "2rem",
            borderTop: "1px solid var(--color-border)",
          }}
        >
          © {new Date().getFullYear()} MONOLITH — Architecture &amp; Spatial
          Design
        </footer>
      </div>
    </>
  );
}
