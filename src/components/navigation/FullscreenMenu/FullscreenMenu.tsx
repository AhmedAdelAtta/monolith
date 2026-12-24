import { useEffect, useRef } from "react";
import { NavLink } from "react-router-dom";
import styles from "./FullscreenMenu.module.css";

const links = [
  { label: "Home", path: "/" },
  { label: "Projects", path: "/projects" },
  { label: "Studio", path: "/studio" },
  { label: "Contact", path: "/contact" },
];

interface FullscreenMenuProps {
  open: boolean;
  onClose: () => void;
}

export default function FullscreenMenu({ open, onClose }: FullscreenMenuProps) {
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const element = dialog.current;

    if (!element) return;

    if (open && !element.open) {
      element.showModal();
    } else if (!open && element.open) {
      element.close();
    }
  }, [open]);

  return (
    <dialog
      ref={dialog}
      id="fullscreen-menu"
      className={styles.menu}
      aria-label="Site navigation"
      onClose={onClose}
      data-lenis-prevent
    >
      <div className={styles.inner}>
        <div className={styles.top}>
          <span className={styles.brand}>MONOLITH</span>

          <button className={styles.close} onClick={onClose} autoFocus>
            Close <span aria-hidden="true">×</span>
          </button>
        </div>

        <nav className={styles.navigation} aria-label="Full-screen navigation">
          {links.map((link, index) => (
            <div className={styles.row} key={link.path}>
              <NavLink
                to={link.path}
                end={link.path === "/"}
                onClick={onClose}
                className={styles.link}
                style={{
                  animationDelay: `${index * 90}ms`,
                }}
              >
                <span className={styles.number}>0{index + 1}</span>

                <span>{link.label}.</span>

                <span className={styles.arrow} aria-hidden="true">
                  ↗
                </span>
              </NavLink>
            </div>
          ))}
        </nav>

        <div className={styles.bottom}>
          <span>Independent architecture studio</span>
          <span>Space / Form / Silence</span>
        </div>
      </div>
    </dialog>
  );
}
