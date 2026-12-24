import { useEffect, type ReactNode } from "react";
import { useLocation } from "react-router-dom";
import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

interface SmoothScrollProviderProps {
  children: ReactNode;
}

export default function SmoothScrollProvider({
  children,
}: SmoothScrollProviderProps) {
  const { pathname } = useLocation();

  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

    let cleanup: (() => void) | undefined;

    const initialize = () => {
      cleanup?.();
      cleanup = undefined;

      if (mediaQuery.matches) return;

      const lenis = new Lenis({
        duration: 1.2,
        smoothWheel: true,
        autoRaf: false,
        syncTouch: false,
      });

      const updateScrollTrigger = () => {
        ScrollTrigger.update();
      };

      const tick = (time: number) => {
        lenis.raf(time * 1000);
      };

      lenis.on("scroll", updateScrollTrigger);
      gsap.ticker.add(tick);

      cleanup = () => {
        gsap.ticker.remove(tick);
        lenis.off("scroll", updateScrollTrigger);
        lenis.destroy();
      };
    };

    initialize();

    mediaQuery.addEventListener("change", initialize);

    return () => {
      mediaQuery.removeEventListener("change", initialize);
      cleanup?.();
    };
  }, []);

  useEffect(() => {
    window.scrollTo({
      top: 0,
      left: 0,
      behavior: "instant",
    });

    const frame = requestAnimationFrame(() => {
      ScrollTrigger.refresh();
    });

    return () => cancelAnimationFrame(frame);
  }, [pathname]);

  return <>{children}</>;
}
