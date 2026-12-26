import { useState } from "react";
import ContentLink from "../../../content/ContentLink";
import { useSection } from "../../../content/siteContent";
import Brand from "../../ui/Brand/Brand";
import FullscreenMenu from "../FullscreenMenu/FullscreenMenu";
import styles from "./Header.module.css";

export default function Header() {
  const { content: navigation } = useSection("navigation");
  const { content: branding } = useSection("branding");
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <>
      <header className={styles.header}>
        <button
          className={styles.menuButton}
          aria-label="Open navigation menu"
          aria-expanded={menuOpen}
          aria-controls="fullscreen-menu"
          onClick={() => setMenuOpen(true)}
        >
          <span />
          <span />
          <span />
        </button>

        <div className={styles.identity}>
          <Brand />

          <span className={styles.descriptor}>
            {branding.tagline === "Architecture & Spatial Design" ? (
              <>
                Architecture &amp;
                <br />
                Spatial Design
              </>
            ) : (
              branding.tagline
            )}
          </span>
        </div>

        <nav className={styles.navigation} aria-label="Main navigation">
          {navigation.links
            .filter((link) => link.href !== "/")
            .map((link, index) => (
              <ContentLink key={index} link={link} nav />
            ))}
          {navigation.cta && <ContentLink link={navigation.cta} nav />}
        </nav>
      </header>

      <FullscreenMenu open={menuOpen} onClose={() => setMenuOpen(false)} />
    </>
  );
}
