import { useRef } from "react";
import { useOutletContext } from "react-router-dom";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { ScrollTrigger } from "gsap/ScrollTrigger";

import type { LayoutContext } from "../../components/layout/MainLayout";
import ContentLink from "../../content/ContentLink";
import { useSection } from "../../content/siteContent";
import styles from "./Studio.module.css";

gsap.registerPlugin(useGSAP, ScrollTrigger);

export default function Studio() {
  const { ready } = useOutletContext<LayoutContext>();
  const root = useRef<HTMLElement>(null);
  const heroFrame = useRef<HTMLElement>(null);
  const heroImage = useRef<HTMLImageElement>(null);
  const { content, image } = useSection("studio");
  const hero = image(content.heroMediaId, {
    src: "/images/studio/model.webp",
    alt: "Concrete architectural model in the MONOLITH studio",
  });
  const story = image(content.story.imageMediaId, {
    src: "/images/studio/philosophy.webp",
    alt: "Minimalist concrete interior shaped by light and shadow",
  });

  useGSAP(
    () => {
      const frame = heroFrame.current;
      const photo = heroImage.current;

      if (!ready || !frame || !photo) return;

      const motion = gsap.matchMedia();
      motion.add(
        "(min-width: 52rem) and (prefers-reduced-motion: no-preference)",
        () => {
          gsap.fromTo(
            photo,
            { yPercent: -5 },
            {
              yPercent: 5,
              ease: "none",
              scrollTrigger: {
                trigger: frame,
                start: "top bottom",
                end: "bottom top",
                scrub: true,
              },
            },
          );
        },
      );

      return () => motion.revert();
    },
    { scope: root, dependencies: [ready, hero?.src], revertOnUpdate: true },
  );

  return (
    <article className={styles.studio} ref={root} data-ready={ready}>
      <header className={`container ${styles.hero}`}>
        <div className={styles.heroCopy}>
          <p className="technical-label">{content.eyebrow}</p>
          <h1 className={styles.title}>{content.title}</h1>
        </div>
        {content.introduction && (
          <p className={styles.intro}>{content.introduction}</p>
        )}
      </header>

      {hero && (
        <figure ref={heroFrame} className={styles.heroFrame}>
          <img
            ref={heroImage}
            src={hero.src}
            alt={hero.alt}
            fetchPriority="high"
          />
        </figure>
      )}

      <section
        className={`container ${styles.story}`}
        data-has-image={Boolean(story)}
      >
        <div className={styles.storyCopy}>
          <h2 className={styles.sectionTitle}>{content.story.title}</h2>
          {content.story.description && <p>{content.story.description}</p>}
        </div>
        {story && (
          <figure className={styles.storyFrame}>
            <img
              src={story.src}
              alt={story.alt}
              loading="lazy"
              decoding="async"
            />
          </figure>
        )}
      </section>

      <section className={styles.method}>
        <div className={`container ${styles.methodInner}`}>
          <header className={styles.methodHeader}>
            <h2 className={styles.sectionTitle}>{content.philosophy.title}</h2>
            {content.philosophy.description && (
              <p>{content.philosophy.description}</p>
            )}
          </header>

          {content.philosophy.principles.length > 0 && (
            <ol className={styles.principles}>
              {content.philosophy.principles.map((principle, index) => (
                <li key={index}>
                  <span className="technical-label" aria-hidden="true">
                    {String(index + 1).padStart(2, "0")} /
                  </span>
                  <h3>{principle.title}</h3>
                  {principle.description && <p>{principle.description}</p>}
                </li>
              ))}
            </ol>
          )}

          {content.statistics.length > 0 && (
            <dl className={styles.statistics}>
              {content.statistics.map(({ value, label }, index) => (
                <div key={index}>
                  <dt className="technical-label">{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      </section>

      {content.team.length > 0 && (
        <section className={`container ${styles.team}`}>
          <h2 className={styles.sectionTitle}>Team</h2>
          <div className={styles.teamGrid}>
            {content.team.map((member, index) => {
              const photo = image(member.imageMediaId);

              return (
                <article className={styles.member} key={index}>
                  {photo && (
                    <img
                      src={photo.src}
                      alt={photo.alt}
                      loading="lazy"
                      decoding="async"
                    />
                  )}
                  <h3>{member.name}</h3>
                  {member.role && (
                    <p className="technical-label">{member.role}</p>
                  )}
                  {member.biography && <p>{member.biography}</p>}
                </article>
              );
            })}
          </div>
        </section>
      )}

      <div className={`container ${styles.closing}`}>
        <ContentLink className={styles.cta} link={content.cta}>
          <span>{content.cta.label}</span>
          <span aria-hidden="true">↗</span>
        </ContentLink>
      </div>
    </article>
  );
}
