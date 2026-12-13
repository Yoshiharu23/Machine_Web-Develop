"use client";

import { useEffect, useRef, type ReactNode } from "react";
import styles from "./hero-sequence.module.css";

type HeroSequenceProps = { first: ReactNode; second: ReactNode; children: ReactNode };

export function HeroSequence({ first, second, children }: HeroSequenceProps) {
  const root = useRef<HTMLDivElement>(null);
  const poster = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = root.current;
    const last = poster.current;
    if (!element || !last || !("ResizeObserver" in window)) return;

    // Let each tall scene scroll to its bottom before the next one covers it.
    const scenes = Array.from(element.querySelectorAll<HTMLElement>("[data-sticky-scene]"));
    const measure = () => {
      for (const scene of scenes) {
        scene.style.setProperty("--scene-top", `${Math.min(0, window.innerHeight - scene.offsetHeight)}px`);
      }
      element.dataset.ready = "true";
    };
    const observer = new ResizeObserver(measure);
    scenes.forEach(scene => observer.observe(scene));
    window.addEventListener("resize", measure);
    measure();

    // Start the original poster's line-by-line reveal when it enters the viewport.
    let entrance: IntersectionObserver | undefined;
    if ("IntersectionObserver" in window) {
      last.style.setProperty("--poster-play", "paused");
      entrance = new IntersectionObserver(entries => {
        if (entries.some(entry => entry.isIntersecting)) {
          last.style.removeProperty("--poster-play");
          entrance?.disconnect();
        }
      });
      entrance.observe(last);
    }
    return () => {
      observer.disconnect();
      entrance?.disconnect();
      window.removeEventListener("resize", measure);
      last.style.removeProperty("--poster-play");
    };
  }, []);

  return (
    <div ref={root} className={styles.sequence}>
      <div className={styles.first} data-hero-first data-sticky-scene>{first}</div>
      <div className={styles.second} data-hero-second data-sticky-scene>{second}</div>
      <div ref={poster} className={styles.third} data-hero-third>
        {children}
        <p className={styles.scrollCue} aria-hidden="true"><span>03 / 03</span> SCROLL TO NEXT <span>↓</span></p>
      </div>
    </div>
  );
}
