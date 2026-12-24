import { useRef } from "react";
import { Link } from "react-router-dom";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import styles from "../../Home.module.css";

gsap.registerPlugin(useGSAP, ScrollTrigger);

export default function StudioPreview() {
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
            <img
              src="/images/studio/model.webp"
              alt="Minimal architectural scale model in a design studio"
              loading="lazy"
              onError={(event) => {
                event.currentTarget.hidden = true;
              }}
            />
          </div>

          <figcaption>
            <span>FIG. 03 — Form study</span>
            <span>Material / Process</span>
          </figcaption>
        </figure>

        <div className={styles.studioContent} data-studio-content>
          <span className={styles.sideLabel} data-studio-reveal>
            Architecture beyond convention
          </span>

          <h2 data-studio-reveal>
            We question
            <br />
            the expected.
          </h2>

          <p data-studio-reveal>
            MONOLITH is an independent architecture and spatial design practice
            exploring the relationship between human experience, materiality and
            the built environment.
          </p>

          <p data-studio-reveal>
            Our approach begins with reduction. We remove the unnecessary to
            reveal the essential.
          </p>

          <Link to="/studio" className={styles.textLink} data-studio-reveal>
            Discover the studio <span>↗</span>
          </Link>
        </div>
      </div>

      <div className={styles.studioMetrics}>
        {[
          ["04", "Concept projects"],
          ["04", "Architectural disciplines"],
          ["01", "Design philosophy"],
        ].map(([number, label]) => (
          <div key={label} className={styles.metric}>
            <strong>{number}</strong>
            <span>{label}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
