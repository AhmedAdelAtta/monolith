import { useEffect, useRef } from "react";
import ContentLink from "../../../content/ContentLink";
import { useSection } from "../../../content/siteContent";
import styles from "./FullscreenMenu.module.css";

interface FullscreenMenuProps {
  open: boolean;
  onClose: () => void;
}

export default function FullscreenMenu({ open, onClose }: FullscreenMenuProps) {
  const { content } = useSection("navigation");
  const { content: branding } = useSection("branding");
  const links = content.cta ? [...content.links, content.cta] : content.links;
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
          <span className={styles.brand}>{branding.siteName}</span>

          <button className={styles.close} onClick={onClose} autoFocus>
            Close <span aria-hidden="true">×</span>
          </button>
        </div>

        <nav className={styles.navigation} aria-label="Full-screen navigation">
          {links.map((link, index) => (
            <div className={styles.row} key={index}>
              <ContentLink
                link={link}
                nav
                onClick={onClose}
                className={styles.link}
                style={{
                  animationDelay: `${index * 90}ms`,
                }}
              >
                <span className={styles.number}>
                  {String(index + 1).padStart(2, "0")}
                </span>

                <span>{link.label}.</span>

                <span className={styles.arrow} aria-hidden="true">
                  ↗
                </span>
              </ContentLink>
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
