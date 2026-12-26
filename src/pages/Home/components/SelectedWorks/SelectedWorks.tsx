import { useSection, useProjects } from "../../../../content/siteContent";
import ContentLink from "../../../../content/ContentLink";
import { useRef } from "react";
import { Link } from "react-router-dom";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { ScrollTrigger } from "gsap/ScrollTrigger";

import DistortionImage from "../../../../components/webgl/DistortionImage/DistortionImage";

import styles from "../../Home.module.css";

gsap.registerPlugin(useGSAP, ScrollTrigger);

export default function SelectedWorks() {
  const { selectedWorks } = useSection("homepage").content;
  const featuredProjects = (useProjects() ?? []).filter(
    (project) => project.featured,
  );
  const featuredCount = featuredProjects.length;
  const root = useRef<HTMLElement>(null);
  const viewport = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const progress = useRef<HTMLDivElement>(null);
  const counter = useRef<HTMLSpanElement>(null);

  useGSAP(
    () => {
      const media = gsap.matchMedia();

      media.add(
        "(min-width: 1024px) and (hover: hover) and (prefers-reduced-motion: no-preference)",
        () => {
          if (!track.current || !viewport.current) return;

          const trackElement = track.current;
          const viewportElement = viewport.current;

          const distance = () =>
            Math.max(trackElement.scrollWidth - viewportElement.clientWidth, 0);

          const tween = gsap.to(trackElement, {
            x: () => -distance(),
            ease: "none",
            scrollTrigger: {
              trigger: root.current,
              start: "top top",
              end: () => `+=${Math.max(distance(), 1)}`,
              pin: true,
              scrub: 0.8,
              invalidateOnRefresh: true,
              onUpdate: (self) => {
                if (progress.current) {
                  gsap.set(progress.current, {
                    scaleX: self.progress,
                  });
                }

                if (counter.current) {
                  const index = Math.min(
                    featuredCount,
                    Math.floor(self.progress * featuredCount) + 1,
                  );

                  counter.current.textContent = String(index).padStart(2, "0");
                }
              },
            },
          });

          function handleFocus(event: FocusEvent) {
            const target = event.target;

            if (!(target instanceof HTMLElement)) return;
            if (!target.matches(":focus-visible")) return;

            const card = target.closest<HTMLElement>("[data-project-card]");

            const trigger = tween.scrollTrigger;

            if (!card || !trigger || !distance()) return;

            const ratio = gsap.utils.clamp(0, 1, card.offsetLeft / distance());

            viewportElement.scrollLeft = 0;

            trigger.scroll(
              trigger.start + ratio * (trigger.end - trigger.start),
            );

            ScrollTrigger.update();
          }

          trackElement.addEventListener("focusin", handleFocus);

          return () => {
            trackElement.removeEventListener("focusin", handleFocus);
          };
        },
      );

      return () => media.revert();
    },
    { scope: root, dependencies: [featuredCount], revertOnUpdate: true },
  );

  return (
    <section ref={root} className={styles.works}>
      <div className={styles.sectionMeta}>
        <span>{selectedWorks.eyebrow}</span>

        <span>
          <span ref={counter}>{featuredCount ? "01" : "00"}</span>
          {" — "}
          {String(featuredCount).padStart(2, "0")}
        </span>
      </div>

      <div className={styles.worksHeading}>
        <div>
          <h2>{selectedWorks.title}</h2>
          {selectedWorks.description && <p>{selectedWorks.description}</p>}
        </div>

        <ContentLink link={selectedWorks.cta} className={styles.textLink}>
          {selectedWorks.cta.label} <span aria-hidden="true">↗</span>
        </ContentLink>
      </div>

      <div ref={viewport} className={styles.worksViewport}>
        <div ref={track} className={styles.worksTrack}>
          {featuredProjects.map((project) => (
            <article
              key={project.id}
              className={styles.projectCard}
              data-project-card
            >
              <Link
                to={`/projects/${project.slug}`}
                className={styles.projectLink}
              >
                <div className={styles.projectImage}>
                  {project.cover && (
                    <DistortionImage
                      src={project.cover.src}
                      alt={project.cover.alt}
                    />
                  )}

                  <span className={styles.projectNumber}>{project.number}</span>

                  <span className={styles.projectArrow}>↗</span>
                </div>

                <div className={styles.projectInformation}>
                  <h3>{project.title}.</h3>

                  <span>{project.year}</span>
                </div>

                <div className={styles.projectCaption}>
                  <span>{project.category}</span>
                  <span>{project.location}</span>
                </div>
              </Link>
            </article>
          ))}
        </div>
      </div>

      <div className={styles.worksBottom}>
        <div className={styles.worksProgress}>
          <div ref={progress} />
        </div>

        <span>Explore the collection</span>
      </div>
    </section>
  );
}
