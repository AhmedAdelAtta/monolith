import ContentLink from "../../content/ContentLink";
import SiteMetadata from "../../content/SiteMetadata";
import { usePublicContent, useSection } from "../../content/siteContent";
import { useCallback, useState } from "react";
import { Outlet } from "react-router-dom";
import Header from "../navigation/Header/Header";
import Preloader from "../animations/Preloader/Preloader";

export interface LayoutContext {
  ready: boolean;
}

export default function MainLayout() {
  const publicContent = usePublicContent();
  const { content: footer } = useSection("footer");
  const [ready, setReady] = useState(false);

  const handlePreloaderComplete = useCallback(() => {
    setReady(true);
  }, []);

  return (
    <>
      <SiteMetadata />
      {!ready && <Preloader onComplete={handlePreloaderComplete} />}

      <div inert={!ready}>
        <a href="#main-content" className="skip-link">
          Skip to content
        </a>

        <Header />

        <main id="main-content">
          {publicContent ? (
            <Outlet context={{ ready }} />
          ) : (
            ready && (
              <p className="container section-spacing" role="status">
                Loading MONOLITH…
              </p>
            )
          )}
        </main>

        <footer
          className="container technical-label"
          style={{
            paddingBlock: "2rem",
            borderTop: "1px solid var(--color-border)",
          }}
        >
          {footer.statement && <p>{footer.statement}</p>}
          {footer.navigationLinks.length > 0 && (
            <nav aria-label="Footer navigation">
              {footer.navigationLinks.map((link, index) => (
                <p key={index}>
                  <ContentLink link={link} />
                </p>
              ))}
            </nav>
          )}
          {footer.socialLinks.map((link, index) => (
            <p key={index}>
              <a href={link.href}>{link.platform}</a>
            </p>
          ))}
          {footer.contactEmail && (
            <p>
              <a href={`mailto:${footer.contactEmail}`}>
                {footer.contactEmail}
              </a>
            </p>
          )}
          {footer.copyright && (
            <p>
              © {new Date().getFullYear()} {footer.copyright}
            </p>
          )}
        </footer>
      </div>
    </>
  );
}
