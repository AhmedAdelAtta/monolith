import { useSection } from "../../../../content/siteContent";
import ContentLink from "../../../../content/ContentLink";
import { useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import styles from "./Hero.module.css";

gsap.registerPlugin(useGSAP, ScrollTrigger);

interface HeroProps {
  ready: boolean;
}

export default function Hero({ ready }: HeroProps) {
  const page = useSection("homepage");
  const { hero } = page.content;
  const heroImage = page.image(hero.imageMediaId, {
    src: "/images/projects/the-void/cover.webp",
    alt: "Monumental concrete architecture with dramatic geometric forms",
  });
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const media = gsap.matchMedia();

      media.add("(prefers-reduced-motion: no-preference)", () => {
        if (!ready) {
          gsap.set("[data-hero-word]", {
            yPercent: 110,
          });

          gsap.set("[data-hero-image]", {
            clipPath: "inset(0 100% 0 0)",
          });

          gsap.set("[data-hero-meta]", {
            opacity: 0,
          });

          return;
        }

        const timeline = gsap.timeline();

        timeline
          .fromTo(
            "[data-hero-image]",
            {
              clipPath: "inset(0 100% 0 0)",
            },
            {
              clipPath: "inset(0 0% 0 0)",
              duration: 1.4,
              ease: "power4.inOut",
            },
          )
          .fromTo(
            "[data-hero-word]",
            { yPercent: 110 },
            {
              yPercent: 0,
              duration: 1.1,
              stagger: 0.13,
              ease: "power4.out",
            },
            0.15,
          )
          .fromTo(
            "[data-hero-meta]",
            {
              opacity: 0,
              y: 15,
            },
            {
              opacity: 1,
              y: 0,
              duration: 0.7,
              stagger: 0.08,
              ease: "power3.out",
            },
            0.7,
          )
          .fromTo(
            "[data-blueprint]",
            {
              opacity: 0,
              scale: 0.92,
            },
            {
              opacity: 1,
              scale: 1,
              duration: 1.2,
              ease: "power3.out",
            },
            0.8,
          );

        gsap.to("[data-parallax]", {
          yPercent: 12,
          scale: 1.08,
          ease: "none",
          scrollTrigger: {
            trigger: root.current,
            start: "top top",
            end: "bottom top",
            scrub: true,
          },
        });
      });

      return () => media.revert();
    },
    {
      scope: root,
      dependencies: [ready],
      revertOnUpdate: true,
    },
  );

  return (
    <section ref={root} className={styles.hero}>
      <div className={styles.grid} aria-hidden="true">
        {Array.from({ length: 12 }, (_, index) => (
          <span key={index} />
        ))}
      </div>

      <div className={styles.imageFrame} data-hero-image>
        {heroImage && (
          <img
            className={styles.image}
            data-parallax
            src={heroImage.src}
            alt={heroImage.alt}
            fetchPriority="high"
            onError={(event) => {
              event.currentTarget.hidden = true;
            }}
          />
        )}

        <div className={styles.imageOverlay} />

        <svg
          className={styles.blueprint}
          data-blueprint
          viewBox="0 0 500 500"
          fill="none"
          aria-hidden="true"
        >
          <g stroke="currentColor" strokeWidth=".7">
            <circle cx="250" cy="250" r="200" />
            <circle cx="250" cy="250" r="145" strokeDasharray="3 6" />

            <path d="M0 250H500M250 0V500" />

            <path
              d="M100 320V150L250 65L400 150V320L250 405Z
                 M100 150L250 235L400 150
                 M250 235V405
                 M250 65V235L400 320
                 M100 320L250 235"
            />

            <path
              d="M80 150H100M80 320H100M80 150V320
                 M400 150H420M400 320H420M420 150V320"
            />
          </g>

          <rect x="245" y="245" width="10" height="10" fill="#B84B32" />
        </svg>

        <div className={styles.imageAnnotation} data-hero-meta>
          <span>FIG. 01</span>
          <span>{hero.imageLabel}</span>
        </div>
      </div>

      <div className={styles.content}>
        <div className={styles.eyebrow} data-hero-meta>
          <span>01 /</span>
          {hero.eyebrow}
        </div>

        <h1 className={styles.title}>
          {hero.titleLines.map((word, index) => (
            <span className={styles.wordMask} key={index}>
              <span data-hero-word>{word}</span>
            </span>
          ))}
        </h1>

        <p className={styles.description} data-hero-meta>
          {hero.description}
        </p>

        <ContentLink link={hero.cta} className={styles.explore} data-hero-meta>
          {hero.cta.label}
          <span aria-hidden="true">↗</span>
        </ContentLink>
      </div>

      <div className={styles.bottom} data-hero-meta>
        <span className={styles.scroll}>
          <span className={styles.scrollLine} />
          Scroll to explore ↓
        </span>

        <span className={styles.index}>MONOLITH / 001</span>
      </div>

      <span className={styles.crosshair} aria-hidden="true">
        +
      </span>
    </section>
  );
}
