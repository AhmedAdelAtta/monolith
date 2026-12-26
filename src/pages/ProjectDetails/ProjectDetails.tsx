import { useRef } from "react";
import { Link, useParams, useOutletContext } from "react-router-dom";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

import { useProjects } from "../../content/siteContent";
import type { Project } from "../../types/project";
import type { LayoutContext } from "../../components/layout/MainLayout";

import DistortionImage from "../../components/webgl/DistortionImage/DistortionImage";

import styles from "./ProjectDetails.module.css";

gsap.registerPlugin(ScrollTrigger, useGSAP);

function Arrow({
  direction = "diagonal",
}: {
  direction?: "diagonal" | "left" | "right";
}) {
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
      {direction === "left" ? (
        <path d="M20 12H4M4 12l7-7M4 12l7 7" />
      ) : direction === "right" ? (
        <path d="M4 12h16M20 12l-7-7M20 12l-7 7" />
      ) : (
        <path d="M5 19 19 5M5 5h14v14" />
      )}
    </svg>
  );
}

function ConceptDiagram({ category }: { category: Project["category"] }) {
  return (
    <svg viewBox="0 0 600 400" className={styles.diagramSvg} aria-hidden="true">
      <g stroke="currentColor" strokeWidth="0.5" opacity="0.2">
        {Array.from({ length: 13 }, (_, index) => (
          <path key={`vertical-${index}`} d={`M${index * 50} 0V400`} />
        ))}

        {Array.from({ length: 9 }, (_, index) => (
          <path key={`horizontal-${index}`} d={`M0 ${index * 50}H600`} />
        ))}
      </g>

      <g
        fill="none"
        stroke="currentColor"
        strokeWidth="0.8"
        strokeDasharray="5 6"
        opacity="0.5"
      >
        <path d="M300 25V375M75 200H525" />
        <circle cx="300" cy="200" r="150" />
        <circle cx="300" cy="200" r="100" />
        <path d="M150 50 450 350M450 50 150 350" />
      </g>

      <g fill="none" stroke="currentColor" strokeWidth="1.5" data-diagram-line>
        {category === "Cultural" && (
          <>
            <path d="M150 100H450V300H150Z" />
            <path d="M235 160H365V300H235Z" />
            <path d="M150 100 235 160M450 100 365 160" />
            <path d="M150 300 235 300M365 300 450 300" />
            <path d="M175 80H475V280" />
            <path d="M150 100 175 80M450 100 475 80" />
          </>
        )}

        {category === "Residential" && (
          <>
            <path d="M100 130H500V160H100Z" />
            <path d="M140 160V290H460V160" />
            <path d="M220 160V290M380 160V290" />
            <path d="M100 290H500M80 320H520" />
            <path d="M170 250H430V270H170Z" />
          </>
        )}

        {category === "Experimental" && (
          <>
            <path d="M120 300 310 65 480 300Z" />
            <path d="M120 300 380 130 480 300" />
            <path d="M310 65 280 300" />
            <path d="M380 130 280 300" />
            <path d="M170 240 440 240" />
          </>
        )}

        {category === "Public" && (
          <>
            <path d="M130 90H470V310H130Z" />
            <path d="M150 120H450V280H150Z" />

            {Array.from({ length: 6 }, (_, index) => (
              <path key={index} d={`M${175 + index * 50} 120V280`} />
            ))}

            <path d="M150 170H450M150 230H450" />
          </>
        )}
      </g>

      <g fill="none" stroke="var(--color-accent)" strokeWidth="1.5">
        <path d="M285 200H315M300 185V215" />
        <circle cx="300" cy="200" r="8" />

        <path d="M35 35H65M35 35V65" />
        <path d="M565 35H535M565 35V65" />
        <path d="M35 365H65M35 365V335" />
        <path d="M565 365H535M565 365V335" />
      </g>
    </svg>
  );
}

function ProjectCaseStudy({
  project,
  nextProject,
}: {
  project: Project;
  nextProject: Project;
}) {
  const root = useRef<HTMLElement>(null);
  const { ready } = useOutletContext<LayoutContext>();

  const specifications = [
    { label: "Location", value: project.location },
    { label: "Typology", value: project.category },
    { label: "Area", value: project.area },
    { label: "Year", value: project.year },
    { label: "Status", value: project.status },
  ];

  useGSAP(
    () => {
      if (!ready) return;

      const media = gsap.matchMedia();

      media.add("(prefers-reduced-motion: no-preference)", () => {
        const timeline = gsap.timeline({
          defaults: {
            ease: "power4.out",
          },
        });

        timeline
          .from("[data-project-meta]", {
            opacity: 0,
            y: 16,
            duration: 0.7,
            stagger: 0.1,
          })
          .from(
            "[data-project-title]",
            {
              yPercent: 115,
              duration: 1.3,
              stagger: 0.09,
            },
            0.1,
          )
          .from(
            "[data-project-subtitle]",
            {
              opacity: 0,
              y: 24,
              duration: 0.9,
            },
            0.45,
          )
          .from(
            "[data-project-hero]",
            {
              clipPath: "inset(0 0 100% 0)",
              duration: 1.4,
              clearProps: "clipPath",
            },
            0.55,
          );

        const hero = root.current?.querySelector("[data-project-hero]");

        const heroImage = root.current?.querySelector(
          "[data-project-hero-image]",
        );

        if (hero && heroImage) {
          gsap.fromTo(
            heroImage,
            { yPercent: -5 },
            {
              yPercent: 5,
              ease: "none",
              scrollTrigger: {
                trigger: hero,
                start: "top bottom",
                end: "bottom top",
                scrub: 1,
              },
            },
          );
        }

        const revealElements = root.current?.querySelectorAll<HTMLElement>(
          "[data-project-reveal]",
        );

        revealElements?.forEach((element) => {
          gsap.from(element, {
            opacity: 0,
            y: 40,
            duration: 1,
            ease: "power3.out",
            scrollTrigger: {
              trigger: element,
              start: "top 88%",
              once: true,
            },
          });
        });

        const diagram = root.current?.querySelector("[data-project-diagram]");

        if (diagram) {
          gsap.from(diagram.querySelectorAll("[data-diagram-line] path"), {
            opacity: 0,
            scale: 0.85,
            transformOrigin: "50% 50%",
            duration: 0.9,
            stagger: 0.08,
            ease: "power3.out",
            scrollTrigger: {
              trigger: diagram,
              start: "top 80%",
              once: true,
            },
          });
        }

        const galleryImages = root.current?.querySelectorAll<HTMLElement>(
          "[data-gallery-frame]",
        );

        galleryImages?.forEach((frame) => {
          const image = frame.querySelector("img");

          if (!image) return;

          gsap.from(frame, {
            clipPath: "inset(0 0 100% 0)",
            duration: 1.2,
            ease: "power4.out",
            clearProps: "clipPath",
            scrollTrigger: {
              trigger: frame,
              start: "top 85%",
              once: true,
            },
          });

          gsap.fromTo(
            image,
            { yPercent: -4 },
            {
              yPercent: 4,
              ease: "none",
              scrollTrigger: {
                trigger: frame,
                start: "top bottom",
                end: "bottom top",
                scrub: 1,
              },
            },
          );
        });

        const nextSection = root.current?.querySelector("[data-next-project]");

        if (nextSection) {
          gsap.from(nextSection.querySelectorAll("[data-next-reveal]"), {
            opacity: 0,
            y: 45,
            duration: 1.1,
            stagger: 0.12,
            ease: "power4.out",
            scrollTrigger: {
              trigger: nextSection,
              start: "top 80%",
              once: true,
            },
          });
        }

        ScrollTrigger.refresh();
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
    <article ref={root} className={styles.caseStudy}>
      {/* Project header */}

      <header className={styles.projectHeader}>
        <div className={styles.headerGrid} aria-hidden="true">
          {Array.from({ length: 12 }, (_, index) => (
            <span key={index} />
          ))}
        </div>

        <div className={styles.topBar} data-project-meta>
          <Link to="/projects" className={styles.backLink}>
            <Arrow direction="left" />
            <span>All projects</span>
          </Link>

          <span className="technical-label">
            {project.number} / {project.category} / {project.year}
          </span>
        </div>

        <div className={styles.titleBlock}>
          <h1 className={styles.title} aria-label={project.title}>
            {project.title.split(" ").map((word, index) => (
              <span
                key={`${word}-${index}`}
                className={styles.titleMask}
                aria-hidden="true"
              >
                <span data-project-title>
                  {word}

                  {index === project.title.split(" ").length - 1 && (
                    <span className={styles.accent}>.</span>
                  )}
                </span>
              </span>
            ))}
          </h1>

          <div className={styles.titleIndex} data-project-meta>
            <span>FIG.</span>
            <strong>{project.number}</strong>
          </div>
        </div>

        <div className={styles.headerBottom} data-project-subtitle>
          <p className={styles.subtitle}>{project.subtitle}</p>

          <span className="technical-label">
            Architectural concept / {project.year}
          </span>
        </div>
      </header>

      {/* Cinematic hero */}

      <figure className={styles.heroFigure}>
        <div className={styles.heroFrame} data-project-hero>
          {project.cover && (
            <img
              src={project.cover.src}
              alt={project.cover.alt}
              className={styles.heroImage}
              data-project-hero-image
              fetchPriority="high"
              decoding="async"
              onError={(event) => {
                event.currentTarget.hidden = true;
              }}
            />
          )}

          <div className={styles.heroOverlay} />

          <div className={styles.heroCorners} aria-hidden="true">
            <span />
            <span />
            <span />
            <span />
          </div>

          <span className={styles.heroLabel}>MONOLITH / {project.number}</span>

          <span className={styles.heroStatus}>
            {project.status} visualisation
          </span>
        </div>

        <figcaption className={styles.imageCaption}>
          <span>FIG. 01 / {project.title}</span>
          <span>Architectural visualisation</span>
        </figcaption>
      </figure>

      {/* Technical specifications */}

      <section
        className={styles.specifications}
        aria-label="Project specifications"
      >
        <div className={styles.sectionLabel} data-project-reveal>
          <span className={styles.indicator} />
          Project index
        </div>

        <dl className={styles.specificationGrid}>
          {specifications.map((item) => (
            <div
              key={item.label}
              className={styles.specification}
              data-project-reveal
            >
              <dt>{item.label}</dt>
              <dd>{item.value}</dd>
            </div>
          ))}
        </dl>
      </section>

      {/* Editorial concept */}

      <section className={styles.concept}>
        <div className={styles.sectionLabel} data-project-reveal>
          <span className={styles.indicator} />
          01 / The concept
        </div>

        <div className={styles.conceptContent}>
          <div data-project-reveal>
            <h2 className={styles.conceptHeading}>{project.subtitle}</h2>
          </div>

          <div className={styles.conceptText}>
            <p className={styles.description} data-project-reveal>
              {project.description}
            </p>

            <p className={styles.conceptParagraph} data-project-reveal>
              {project.concept}
            </p>

            <div className={styles.conceptSignature} data-project-reveal>
              <span className={styles.signatureLine} />
              <span className="technical-label">
                MONOLITH / Design investigations
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Abstract architectural study */}

      <section className={styles.spatialStudy}>
        <div className={styles.studyIntroduction} data-project-reveal>
          <div className={styles.sectionLabel}>
            <span className={styles.indicator} />
            02 / Spatial investigation
          </div>

          <h2>Form follows intention.</h2>

          <p>
            An abstract exploration of geometry, proportion and the relationship
            between solid and void.
          </p>

          <span className="technical-label">Study / {project.number}</span>
        </div>

        <figure className={styles.diagram} data-project-diagram>
          <div className={styles.diagramHeader}>
            <span>Geometric study</span>
            <span>REF. M-{project.number}</span>
          </div>

          <ConceptDiagram category={project.category} />

          <figcaption className={styles.diagramFooter}>
            <span>Conceptual illustration</span>
            <span>Not to scale</span>
          </figcaption>
        </figure>
      </section>

      {/* Supplementary gallery */}

      {project.gallery.length > 0 && (
        <section className={styles.gallery}>
          <div className={styles.galleryHeader} data-project-reveal>
            <div className={styles.sectionLabel}>
              <span className={styles.indicator} />
              03 / Visual exploration
            </div>

            <h2>Beyond the surface.</h2>
          </div>

          <div className={styles.galleryGrid}>
            {project.gallery.map((image, index) => (
              <figure
                key={`${image.src}-${index}`}
                className={styles.galleryFigure}
              >
                <div className={styles.galleryFrame} data-gallery-frame>
                  <img
                    src={image.src}
                    alt={image.alt}
                    loading="lazy"
                    decoding="async"
                    onError={(event) => {
                      event.currentTarget.hidden = true;
                    }}
                  />
                </div>

                <figcaption className={styles.imageCaption}>
                  <span>FIG. {String(index + 2).padStart(2, "0")}</span>

                  <span>{image.alt}</span>
                </figcaption>
              </figure>
            ))}
          </div>
        </section>
      )}

      {/* Next project */}

      <section className={styles.nextProject} data-next-project>
        <div className={styles.nextHeader} data-next-reveal>
          <span className="technical-label">Continue exploring</span>

          <span className="technical-label">
            Up next / {nextProject.number}
          </span>
        </div>

        <Link to={`/projects/${nextProject.slug}`} className={styles.nextLink}>
          <div className={styles.nextImage} data-next-reveal>
            {nextProject.cover && (
              <DistortionImage
                src={nextProject.cover.src}
                alt={nextProject.cover.alt}
              />
            )}

            <div className={styles.nextImageOverlay} />
          </div>

          <div className={styles.nextContent}>
            <span className="technical-label" data-next-reveal>
              {nextProject.category} / {nextProject.year}
            </span>

            <h2 data-next-reveal>
              {nextProject.title}
              <span className={styles.accent}>.</span>
            </h2>

            <p data-next-reveal>{nextProject.subtitle}</p>

            <div className={styles.nextAction} data-next-reveal>
              <span>Explore project</span>

              <span className={styles.nextArrow}>
                <Arrow direction="right" />
              </span>
            </div>
          </div>
        </Link>

        <div className={styles.nextFooter}>
          <Link to="/projects" className={styles.backLink}>
            <Arrow direction="left" />
            All projects
          </Link>

          <span className="technical-label">Space. Form. Silence.</span>
        </div>
      </section>
    </article>
  );
}

export default function ProjectDetails() {
  const { slug } = useParams<{ slug: string }>();

  const projects = useProjects() ?? [];
  const project = projects.find((item) => item.slug === slug);

  if (!project) {
    return (
      <section className={styles.notFound}>
        <p className="technical-label">Error / 404</p>

        <h1>
          Uncharted<span className={styles.accent}>.</span>
        </h1>

        <p>
          The architectural investigation you are looking for could not be
          found.
        </p>

        <Link to="/projects" className={styles.backLink}>
          <Arrow direction="left" />
          Return to project archive
        </Link>
      </section>
    );
  }

  const currentIndex = projects.findIndex((item) => item.id === project.id);

  const nextProject = projects[(currentIndex + 1) % projects.length];

  return (
    <ProjectCaseStudy
      key={project.slug}
      project={project}
      nextProject={nextProject}
    />
  );
}
