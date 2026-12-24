import { useState } from "react";
import { NavLink } from "react-router-dom";
import Brand from "../../ui/Brand/Brand";
import FullscreenMenu from "../FullscreenMenu/FullscreenMenu";
import styles from "./Header.module.css";

export default function Header() {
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
            Architecture &amp;
            <br />
            Spatial Design
          </span>
        </div>

        <nav className={styles.navigation} aria-label="Main navigation">
          <NavLink to="/projects">Projects</NavLink>
          <NavLink to="/studio">Studio</NavLink>
          <NavLink to="/contact">Contact</NavLink>
        </nav>
      </header>

      <FullscreenMenu open={menuOpen} onClose={() => setMenuOpen(false)} />
    </>
  );
}
