"use client";

import { useEffect, useRef, type ReactNode } from "react";
import styles from "./community-scene.module.css";

/** Only the photo layer moves. Native scrolling and document reading order stay intact. */
export function CommunityScene({ id, children }: { id: string; children: ReactNode }) {
  const root = useRef<HTMLElement>(null);
  useEffect(() => {
    const element = root.current;
    if (!element) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let visible = false;
    const update = () => {
      frame = 0;
      if (reduced.matches) {
        element.style.removeProperty("--photo-shift");
        return;
      }
      const rect = element.getBoundingClientRect();
      const progress = Math.max(0, Math.min(1, (window.innerHeight - rect.top) / (window.innerHeight + rect.height)));
      element.style.setProperty("--photo-shift", `${(0.5 - progress) * 200}px`);
    };
    const schedule = () => {
      if (visible && !frame) frame = requestAnimationFrame(update);
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      schedule();
    }, { rootMargin: "150px" });
    observer.observe(element);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    reduced.addEventListener("change", update);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      reduced.removeEventListener("change", update);
    };
  }, []);
  return <article ref={root} id={id} className={styles.scene} aria-labelledby={`${id}-title`} data-community-scene>{children}</article>;
}
