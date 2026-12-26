import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import { Link } from "react-router-dom";
import gsap from "gsap";
import { Flip } from "gsap/Flip";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

import { useProjects } from "../../content/siteContent";
import DistortionImage from "../../components/webgl/DistortionImage/DistortionImage";

import styles from "./Projects.module.css";

gsap.registerPlugin(Flip, ScrollTrigger, useGSAP);

type Category = string | null;
type ViewMode = "grid" | "list";

function GridIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="19"
      height="19"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      aria-hidden="true"
    >
      <rect x="3" y="3" width="7" height="7" />
      <rect x="14" y="3" width="7" height="7" />
      <rect x="3" y="14" width="7" height="7" />
      <rect x="14" y="14" width="7" height="7" />
    </svg>
  );
}

function ListIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="19"
      height="19"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      aria-hidden="true"
    >
      <path d="M3 5h18M3 12h18M3 19h18" />
    </svg>
  );
}

function ArrowIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="24"
      height="24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      aria-hidden="true"
    >
      <path d="M5 19 19 5M5 5h14v14" />
    </svg>
  );
}

export default function Projects() {
  const projects = useProjects() ?? [];
  const categories = [
    null,
    ...new Set(projects.map((project) => project.category)),
  ];
  const root = useRef<HTMLElement>(null);
  const collection = useRef<HTMLDivElement>(null);

  const [category, setCategory] = useState<Category>(null);
  const [view, setView] = useState<ViewMode>("grid");

  const visibleCount = projects.filter(
    (project) => category === null || project.category === category,
  ).length;

  const { contextSafe } = useGSAP(
    () => {
      const media = gsap.matchMedia();

      media.add("(prefers-reduced-motion: no-preference)", () => {
        const timeline = gsap.timeline({
          defaults: {
            ease: "power4.out",
          },
        });

        timeline
          .from("[data-archive-label]", {
            opacity: 0,
            y: 15,
            duration: 0.7,
          })
          .from(
            "[data-archive-title]",
            {
              yPercent: 115,
              duration: 1.2,
              stagger: 0.12,
            },
            0.1,
          )
          .from(
            "[data-archive-description]",
            {
              opacity: 0,
              y: 20,
              duration: 0.9,
            },
            0.45,
          )
          .from(
            "[data-archive-controls]",
            {
              opacity: 0,
              y: 15,
              duration: 0.7,
            },
            0.65,
          )
          .from(
            "[data-archive-image]",
            {
              clipPath: "inset(0 0 100% 0)",
              duration: 1.1,
              stagger: 0.12,
              clearProps: "clipPath",
            },
            0.75,
          );
      });

      return () => media.revert();
    },
    { scope: root },
  );

  const updateLayout = (nextCategory: Category, nextView: ViewMode) => {
    contextSafe(() => {
      if (nextCategory === category && nextView === view) {
        return;
      }

      const container = collection.current;

      if (!container) return;

      const reducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;

      const cards = Array.from(
        container.querySelectorAll<HTMLElement>("[data-project-card]"),
      );

      const previousCards = cards.filter((card) => !card.hidden);

      const state = reducedMotion ? null : Flip.getState(previousCards);

      flushSync(() => {
        setCategory(nextCategory);
        setView(nextView);
      });

      if (!state) {
        ScrollTrigger.refresh();
        return;
      }

      const nextCards = cards.filter((card) => !card.hidden);

      Flip.from(state, {
        targets: nextCards,
        duration: 0.75,
        ease: "power3.inOut",
        absolute: true,
        scale: true,
        stagger: 0.035,

        onEnter: (elements) =>
          gsap.fromTo(
            elements,
            {
              opacity: 0,
              y: 24,
            },
            {
              opacity: 1,
              y: 0,
              duration: 0.55,
              stagger: 0.06,
              clearProps: "opacity,transform",
            },
          ),

        onComplete: () => {
          ScrollTrigger.refresh();
        },
      });
    })();
  };

  return (
    <section ref={root} className={styles.archive}>
      <header className={styles.archiveHeader}>
        <div className={styles.blueprint} aria-hidden="true">
          {Array.from({ length: 12 }, (_, index) => (
            <span key={index} />
          ))}
        </div>

        <div className={styles.headerMeta} data-archive-label>
          <span className="technical-label">
            <span className={styles.indicator} />
            02 / Project archive
          </span>

          <span className="technical-label">Index — 2024 / 2026</span>
        </div>

        <h1 className={styles.heading}>
          <span className={styles.titleMask}>
            <span data-archive-title>Selected</span>
          </span>

          <span className={styles.titleMask}>
            <span data-archive-title>
              works<span className={styles.accent}>.</span>
            </span>
          </span>
        </h1>

        <div className={styles.headerBottom} data-archive-description>
          <p className={styles.introduction}>
            An ongoing exploration of mass, space, material and the relationship
            between architecture and human experience.
          </p>

          <div className={styles.archiveIndex}>
            <span className={styles.indexNumber}>
              {String(projects.length).padStart(2, "0")}
            </span>

            <span className="technical-label">
              Architectural
              <br />
              investigations
            </span>
          </div>
        </div>
      </header>

      <div className={styles.controls} data-archive-controls>
        <div
          className={styles.filters}
          role="group"
          aria-label="Filter projects by category"
        >
          {categories.map((item) => {
            const count = projects.filter(
              (project) => item === null || project.category === item,
            ).length;

            return (
              <button
                key={item === null ? "all" : `category:${item}`}
                type="button"
                className={styles.filterButton}
                aria-pressed={category === item}
                onClick={() => updateLayout(item, view)}
              >
                {item ?? "All"}

                <sup>{String(count).padStart(2, "0")}</sup>
              </button>
            );
          })}
        </div>

        <div className={styles.viewControls}>
          <span className={styles.resultCount} role="status">
            {String(visibleCount).padStart(2, "0")} projects
          </span>

          <div
            className={styles.viewButtons}
            role="group"
            aria-label="Project display mode"
          >
            <button
              type="button"
              aria-label="Grid view"
              aria-pressed={view === "grid"}
              onClick={() => updateLayout(category, "grid")}
            >
              <GridIcon />
            </button>

            <button
              type="button"
              aria-label="List view"
              aria-pressed={view === "list"}
              onClick={() => updateLayout(category, "list")}
            >
              <ListIcon />
            </button>
          </div>
        </div>
      </div>

      <div
        ref={collection}
        className={`${styles.collection} ${
          view === "list" ? styles.list : styles.grid
        }`}
      >
        {projects.map((project) => (
          <article
            key={project.id}
            data-project-card
            data-flip-id={project.id}
            className={styles.project}
            hidden={category !== null && project.category !== category}
          >
            <Link
              to={`/projects/${project.slug}`}
              className={styles.projectLink}
            >
              <div className={styles.projectImage} data-archive-image>
                {project.cover && (
                  <DistortionImage
                    src={project.cover.src}
                    alt={project.cover.alt}
                  />
                )}

                <div className={styles.imageOverlay} />

                <span className={styles.projectNumber}>
                  FIG. {project.number}
                </span>

                <span className={styles.imageArrow}>
                  <ArrowIcon />
                </span>

                <span className={styles.imageStatus}>
                  {project.status} / {project.year}
                </span>
              </div>

              <div className={styles.projectInfo}>
                <div className={styles.projectIdentity}>
                  <span className={styles.listNumber}>/ {project.number}</span>

                  <h2>{project.title}</h2>

                  <p>{project.subtitle}</p>
                </div>

                <div className={styles.projectMetadata}>
                  <span>{project.category}</span>
                  <span>{project.location}</span>
                  <span>{project.year}</span>
                </div>

                <span className={styles.projectArrow}>
                  <ArrowIcon />
                </span>
              </div>
            </Link>
          </article>
        ))}
      </div>

      {projects.length === 0 && (
        <p role="status">No projects are published yet.</p>
      )}

      <footer className={styles.archiveFooter}>
        <span className="technical-label">
          End of index / {String(visibleCount).padStart(2, "0")}
        </span>

        <span className="technical-label">
          MONOLITH — Architectural investigations
        </span>

        <span className={styles.footerCross} aria-hidden="true">
          +
        </span>
      </footer>
    </section>
  );
}
