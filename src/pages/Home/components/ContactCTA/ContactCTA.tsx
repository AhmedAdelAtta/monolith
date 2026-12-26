import { useSection } from "../../../../content/siteContent";
import ContentLink from "../../../../content/ContentLink";
import { useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import styles from "../../Home.module.css";

gsap.registerPlugin(useGSAP, ScrollTrigger);

export default function ContactCTA() {
  const { contactCta } = useSection("homepage").content;
  const root = useRef<HTMLElement>(null);
  const magnetic = useRef<HTMLAnchorElement>(null);

  useGSAP(
    () => {
      const media = gsap.matchMedia();

      media.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.from("[data-contact-word]", {
          yPercent: 110,
          stagger: 0.12,
          duration: 1.2,
          ease: "power4.out",
          scrollTrigger: {
            trigger: root.current,
            start: "top 65%",
          },
        });

        gsap.from("[data-contact-grid]", {
          scaleY: 0,
          transformOrigin: "bottom",
          stagger: 0.04,
          duration: 1,
          ease: "power3.inOut",
          scrollTrigger: {
            trigger: root.current,
            start: "top 80%",
          },
        });
      });

      media.add(
        "(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)",
        () => {
          const button = magnetic.current;

          if (!button) return;

          const inner = button.querySelector<HTMLElement>(
            "[data-magnetic-inner]",
          );

          if (!inner) return;

          const moveX = gsap.quickTo(inner, "x", {
            duration: 0.45,
            ease: "power3.out",
          });

          const moveY = gsap.quickTo(inner, "y", {
            duration: 0.45,
            ease: "power3.out",
          });

          function handleMove(event: PointerEvent) {
            if (!button) return;

            const bounds = button.getBoundingClientRect();

            moveX((event.clientX - bounds.left - bounds.width / 2) * 0.3);

            moveY((event.clientY - bounds.top - bounds.height / 2) * 0.3);
          }

          function handleLeave() {
            moveX(0);
            moveY(0);
          }

          button.addEventListener("pointermove", handleMove);

          button.addEventListener("pointerleave", handleLeave);

          return () => {
            button.removeEventListener("pointermove", handleMove);

            button.removeEventListener("pointerleave", handleLeave);

            gsap.killTweensOf(inner);
          };
        },
      );

      return () => media.revert();
    },
    { scope: root },
  );

  return (
    <section ref={root} className={styles.contact}>
      <div className={styles.contactGrid} aria-hidden="true">
        {Array.from({ length: 12 }, (_, index) => (
          <span key={index} data-contact-grid />
        ))}
      </div>

      <div className={styles.sectionMeta}>
        <span>{contactCta.eyebrow}</span>
        <span>Monolith</span>
      </div>

      <div className={styles.contactContent}>
        <h2 className={styles.contactHeading}>
          {contactCta.titleLines.map((line, index) => (
            <span key={index}>
              <span data-contact-word>{line}</span>
            </span>
          ))}
        </h2>

        <ContentLink
          ref={magnetic}
          link={contactCta.cta}
          className={styles.magneticButton}
          aria-label={contactCta.cta.label}
        >
          <span data-magnetic-inner>
            <svg viewBox="0 0 64 64" fill="none" aria-hidden="true">
              <path
                d="M12 52L52 12M12 12H52V52"
                stroke="currentColor"
                strokeWidth="2"
              />
            </svg>
          </span>
        </ContentLink>
      </div>

      <div className={styles.contactBottom}>
        <span>{contactCta.description}</span>
        <ContentLink link={contactCta.cta}>
          {contactCta.cta.label} ↗
        </ContentLink>
      </div>
    </section>
  );
}
