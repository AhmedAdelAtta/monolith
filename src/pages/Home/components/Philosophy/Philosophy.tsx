import { useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import styles from "../../Home.module.css";

gsap.registerPlugin(useGSAP, ScrollTrigger);

const principles = [
  {
    number: "01",
    title: "Material honesty",
    description: "Materials expressed in their natural and essential form.",
  },
  {
    number: "02",
    title: "Spatial clarity",
    description: "Architecture defined by proportion, movement and purpose.",
  },
  {
    number: "03",
    title: "Controlled light",
    description: "Light and shadow treated as architectural materials.",
  },
];

export default function Philosophy() {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const media = gsap.matchMedia();

      media.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.from("[data-philosophy-image]", {
          clipPath: "inset(15% 15% 15% 15%)",
          ease: "none",
          scrollTrigger: {
            trigger: "[data-philosophy-frame]",
            start: "top bottom",
            end: "top 30%",
            scrub: true,
          },
        });

        gsap.from("[data-drawing-line]", {
          strokeDasharray: 1,
          strokeDashoffset: 1,
          stagger: 0.15,
          duration: 1.4,
          ease: "power2.inOut",
          scrollTrigger: {
            trigger: "[data-philosophy-frame]",
            start: "top 60%",
          },
        });

        gsap.from("[data-principle]", {
          y: 40,
          opacity: 0,
          stagger: 0.15,
          duration: 0.9,
          ease: "power3.out",
          scrollTrigger: {
            trigger: "[data-principles]",
            start: "top 85%",
          },
        });
      });

      return () => media.revert();
    },
    { scope: root },
  );

  return (
    <section ref={root} className={styles.philosophy}>
      <div className={styles.sectionMeta}>
        <span>04 / The Philosophy</span>
        <span>Study 001</span>
      </div>

      <div className={styles.philosophyFrame} data-philosophy-frame>
        <div className={styles.philosophyImage} data-philosophy-image>
          <img
            src="/images/studio/philosophy.webp"
            alt="Concrete interior illuminated by a shaft of natural light"
            loading="lazy"
            onError={(event) => {
              event.currentTarget.hidden = true;
            }}
          />
        </div>

        <svg
          className={styles.philosophyDrawing}
          viewBox="0 0 500 500"
          fill="none"
          aria-hidden="true"
        >
          <g stroke="currentColor" strokeWidth=".8">
            <circle cx="250" cy="250" r="220" strokeDasharray="3 6" />

            <path d="M0 250H500M250 0V500" opacity=".4" />

            <path
              data-drawing-line
              pathLength="1"
              d="M100 340V160L250 70L400 160V340L250 430Z"
            />

            <path
              data-drawing-line
              pathLength="1"
              d="M100 160L250 250L400 160"
            />

            <path data-drawing-line pathLength="1" d="M250 70V430" />

            <path
              data-drawing-line
              pathLength="1"
              d="M100 340L250 250L400 340"
            />

            <path
              data-drawing-line
              pathLength="1"
              d="M75 160V340M65 160H85M65 340H85"
            />
          </g>

          <rect x="245" y="245" width="10" height="10" fill="#B84B32" />
        </svg>

        <div className={styles.philosophyAnnotation}>
          <span>FIG. 02</span>
          <span>Structure / Light / Void</span>
        </div>
      </div>

      <div className={styles.philosophyContent}>
        <h2>
          Form follows
          <br />
          intention.
        </h2>

        <p>
          Every line has a purpose. Every material has a voice. Every space has
          a reason to exist.
        </p>
      </div>

      <div className={styles.principles} data-principles>
        {principles.map((principle) => (
          <article
            key={principle.number}
            className={styles.principle}
            data-principle
          >
            <span>{principle.number} /</span>
            <h3>{principle.title}</h3>
            <p>{principle.description}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
