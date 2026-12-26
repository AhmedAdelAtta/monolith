import { useSection } from "../../../../content/siteContent";
import ContentLink from "../../../../content/ContentLink";
import { useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import styles from "../../Home.module.css";

gsap.registerPlugin(useGSAP, ScrollTrigger);

export default function StudioPreview() {
  const page = useSection("homepage");
  const { studioPreview } = page.content;
  const photo = page.image(studioPreview.imageMediaId, {
    src: "/images/studio/model.webp",
    alt: "Minimal architectural scale model in a design studio",
  });
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const media = gsap.matchMedia();

      media.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.from("[data-studio-image]", {
          clipPath: "inset(100% 0 0 0)",
          duration: 1.4,
          ease: "power4.inOut",
          scrollTrigger: {
            trigger: root.current,
            start: "top 65%",
          },
        });

        gsap.from("[data-studio-reveal]", {
          opacity: 0,
          y: 35,
          duration: 1,
          stagger: 0.12,
          ease: "power3.out",
          scrollTrigger: {
            trigger: "[data-studio-content]",
            start: "top 80%",
          },
        });
      });

      return () => media.revert();
    },
    { scope: root },
  );

  return (
    <section ref={root} className={styles.studio}>
      <div className={styles.sectionMeta}>
        <span>05 / The Studio</span>
        <span>Independent by design</span>
      </div>

      <div className={styles.studioGrid}>
        <figure className={styles.studioFigure}>
          <div className={styles.studioImage} data-studio-image>
            {photo && (
              <img
                src={photo.src}
                alt={photo.alt}
                loading="lazy"
                onError={(event) => {
                  event.currentTarget.hidden = true;
                }}
              />
            )}
          </div>

          <figcaption>
            <span>FIG. 03 — Form study</span>
            <span>Material / Process</span>
          </figcaption>
        </figure>

        <div className={styles.studioContent} data-studio-content>
          <span className={styles.sideLabel} data-studio-reveal>
            {studioPreview.eyebrow}
          </span>

          <h2 data-studio-reveal style={{ whiteSpace: "pre-line" }}>
            {studioPreview.title}
          </h2>

          {studioPreview.description
            .split(/\n\s*\n/)
            .map((paragraph, index) => (
              <p key={index} data-studio-reveal>
                {paragraph}
              </p>
            ))}

          <ContentLink
            link={studioPreview.cta}
            className={styles.textLink}
            data-studio-reveal
          >
            {studioPreview.cta.label} <span aria-hidden="true">↗</span>
          </ContentLink>
        </div>
      </div>

      <div className={styles.studioMetrics}>
        {studioPreview.statistics.map(({ value, label }, index) => (
          <div key={index} className={styles.metric}>
            <strong>{value}</strong>
            <span>{label}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
