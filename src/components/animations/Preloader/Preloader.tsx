import { useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import styles from "./Preloader.module.css";

gsap.registerPlugin(useGSAP);

interface PreloaderProps {
  onComplete: () => void;
}

export default function Preloader({ onComplete }: PreloaderProps) {
  const root = useRef<HTMLDivElement>(null);
  const counter = useRef<HTMLSpanElement>(null);

  useGSAP(
    () => {
      const reducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;

      if (reducedMotion) {
        onComplete();
        return;
      }

      const progress = { value: 0 };

      const timeline = gsap.timeline({
        onComplete,
      });

      timeline
        .from("[data-grid-line]", {
          scaleY: 0,
          transformOrigin: "center",
          duration: 0.65,
          stagger: 0.035,
          ease: "power3.inOut",
        })
        .from(
          "[data-symbol-part]",
          {
            opacity: 0,
            y: 24,
            duration: 0.65,
            stagger: 0.12,
            ease: "power3.out",
          },
          "-=0.4",
        )
        .from(
          "[data-wordmark]",
          {
            yPercent: 110,
            duration: 0.7,
            ease: "power4.out",
          },
          "-=0.3",
        )
        .to(
          progress,
          {
            value: 100,
            duration: 1.65,
            ease: "power2.inOut",
            onUpdate: () => {
              if (counter.current) {
                counter.current.textContent = String(
                  Math.round(progress.value),
                ).padStart(3, "0");
              }
            },
          },
          0,
        )
        .fromTo(
          "[data-progress]",
          { scaleX: 0 },
          {
            scaleX: 1,
            duration: 1.65,
            ease: "power2.inOut",
          },
          0,
        )
        .to("[data-content]", {
          opacity: 0,
          y: -25,
          duration: 0.35,
          ease: "power2.in",
        })
        .to(root.current, {
          yPercent: -100,
          duration: 0.85,
          ease: "power4.inOut",
        });
    },
    {
      scope: root,
      dependencies: [onComplete],
    },
  );

  return (
    <div ref={root} className={styles.preloader} aria-hidden="true">
      <div className={styles.grid}>
        {Array.from({ length: 12 }, (_, index) => (
          <span key={index} data-grid-line />
        ))}
      </div>

      <div className={styles.top}>
        <span>MONOLITH / INITIALIZING</span>
        <span>SYSTEM 01</span>
      </div>

      <div className={styles.center} data-content>
        <svg viewBox="0 0 180 180" className={styles.symbol} fill="none">
          <circle
            cx="90"
            cy="90"
            r="85"
            stroke="currentColor"
            strokeOpacity=".3"
            strokeDasharray="3 5"
          />

          <path
            d="M90 0V180M0 90H180"
            stroke="currentColor"
            strokeOpacity=".15"
          />

          <g transform="translate(50 34)" fill="currentColor">
            <path data-symbol-part d="M0 84V22L36 0V62L0 84Z" />
            <path data-symbol-part d="M44 0L80 22V84L44 62V0Z" />
            <path
              data-symbol-part
              d="M0 92L36 70L80 92L44 112L0 92Z"
              fill="#999991"
            />
          </g>
        </svg>

        <div className={styles.wordmarkMask}>
          <span data-wordmark>MONOLITH</span>
        </div>

        <p>ARCHITECTURE & SPATIAL DESIGN</p>
      </div>

      <div className={styles.bottom}>
        <div className={styles.progressInfo}>
          <div className={styles.counter}>
            <span ref={counter}>000</span>%
          </div>

          <span>CONSTRUCTING SPACE</span>
        </div>

        <div className={styles.progressTrack}>
          <div className={styles.progress} data-progress />
        </div>
      </div>
    </div>
  );
}
