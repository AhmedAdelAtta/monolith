import { useSection } from "../../../../content/siteContent";
import { useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import styles from "../../Home.module.css";

gsap.registerPlugin(useGSAP, ScrollTrigger);

export default function Manifesto() {
  const { statement, eyebrow, description } =
    useSection("homepage").content.manifesto;
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const media = gsap.matchMedia();

      media.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.fromTo(
          "[data-manifesto-word]",
          { opacity: 0.25 },
          {
            opacity: 1,
            stagger: 0.08,
            ease: "none",
            scrollTrigger: {
              trigger: root.current,
              start: "top 75%",
              end: "bottom 55%",
              scrub: 0.6,
            },
          },
        );

        gsap.from("[data-manifesto-line]", {
          scaleX: 0,
          transformOrigin: "left",
          duration: 1.2,
          ease: "power3.out",
          scrollTrigger: {
            trigger: root.current,
            start: "top 80%",
          },
        });
      });

      return () => media.revert();
    },
    { scope: root },
  );

  return (
    <section ref={root} className={styles.manifesto}>
      <div className={styles.sectionMeta}>
        <span>{eyebrow}</span>
        <span>M — 001</span>
      </div>

      <div className={styles.rule} data-manifesto-line />

      <div className={styles.manifestoContent}>
        <div className={styles.sideLabel}>
          <span className={styles.cross}>+</span>
          <span>The Monolith Principle</span>
        </div>

        <h2 className={styles.manifestoStatement} aria-label={statement}>
          {statement.split(" ").map((word, index) => (
            <span key={index} data-manifesto-word aria-hidden="true">
              {word}{" "}
            </span>
          ))}
        </h2>
      </div>

      <div className={styles.manifestoBottom}>
        <span>{description}</span>
        <span className={styles.cross}>+</span>
      </div>
    </section>
  );
}
