import { Link, useOutletContext } from "react-router-dom";

import type { LayoutContext } from "../../components/layout/MainLayout";
import { useSection } from "../../content/siteContent";
import styles from "./Contact.module.css";

export default function Contact() {
  const { ready } = useOutletContext<LayoutContext>();
  const { content, image } = useSection("contact");
  const photo = image(content.imageMediaId);
  const telephone = content.phone.replace(/[^+\d]/g, "");
  const hasDetails = Boolean(
    telephone ||
    content.address ||
    content.officeHours ||
    content.socialLinks.length,
  );

  return (
    <article className={styles.contact} data-ready={ready}>
      <header className={styles.hero} data-has-image={Boolean(photo)}>
        {photo && (
          <div className={styles.imageFrame}>
            <img src={photo.src} alt={photo.alt} fetchPriority="high" />
          </div>
        )}

        <div className={`container ${styles.heroContent}`}>
          <p className="technical-label">{content.eyebrow}</p>
          <h1 className={styles.title}>{content.title}</h1>
          {content.introduction && (
            <p className={styles.intro}>{content.introduction}</p>
          )}

          {content.email ? (
            <a className={styles.primaryLink} href={`mailto:${content.email}`}>
              <span>{content.email}</span>
              <span className={styles.arrow} aria-hidden="true">
                ↗
              </span>
            </a>
          ) : (
            !hasDetails && (
              <Link className={styles.primaryLink} to="/projects">
                <span>Explore our work</span>
                <span className={styles.arrow} aria-hidden="true">
                  ↗
                </span>
              </Link>
            )
          )}
        </div>
      </header>

      {hasDetails && (
        <section
          className={`container ${styles.details}`}
          aria-labelledby="contact-details"
        >
          <h2 className={styles.detailsHeading} id="contact-details">
            Contact details
          </h2>
          <dl className={styles.detailsGrid}>
            {telephone && (
              <div className={styles.detail}>
                <dt className="technical-label">Phone</dt>
                <dd>
                  <a href={`tel:${telephone}`}>{content.phone}</a>
                </dd>
              </div>
            )}
            {content.address && (
              <div className={styles.detail}>
                <dt className="technical-label">Address</dt>
                <dd>
                  <address>{content.address}</address>
                </dd>
              </div>
            )}
            {content.officeHours && (
              <div className={styles.detail}>
                <dt className="technical-label">Office hours</dt>
                <dd>{content.officeHours}</dd>
              </div>
            )}
            {content.socialLinks.length > 0 && (
              <div className={styles.detail}>
                <dt className="technical-label">Social</dt>
                <dd>
                  <ul>
                    {content.socialLinks.map((link, index) => (
                      <li key={index}>
                        <a href={link.href}>
                          {link.platform} <span aria-hidden="true">↗</span>
                        </a>
                      </li>
                    ))}
                  </ul>
                </dd>
              </div>
            )}
          </dl>
        </section>
      )}
    </article>
  );
}
