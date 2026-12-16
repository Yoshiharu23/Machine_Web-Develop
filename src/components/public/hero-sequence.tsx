"use client";

import { useEffect, useRef, type ReactNode } from "react";
import styles from "./hero-sequence.module.css";

export function HeroSequence({ first, children }: { first: ReactNode; children: ReactNode }) {
  const firstScene = useRef<HTMLDivElement>(null);
  const secondScene = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const poster = firstScene.current;
    const challenge = secondScene.current;
    if (!poster || !challenge || !("ResizeObserver" in window)) return;

    // Change the navigation palette when the second scene reaches the header.
    const header = document.querySelector("header");
    let threshold = 0;
    const updateHeader = () => {
      challenge.toggleAttribute("data-past-first", window.scrollY >= threshold);
    };
    const measure = () => {
      // Tall posters must scroll to their bottom before they stick.
      poster.style.setProperty("--scene-top", `${Math.min(0, window.innerHeight - poster.offsetHeight)}px`);
      poster.dataset.ready = "true";
      threshold = window.scrollY + challenge.getBoundingClientRect().top - (header?.offsetHeight ?? 0);
      updateHeader();
    };
    const observer = new ResizeObserver(measure);
    observer.observe(poster);
    if (header) observer.observe(header);
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", updateHeader, { passive: true });
    measure();

    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", updateHeader);
    };
  }, []);

  return (
    <div className={styles.sequence}>
      <div ref={firstScene} className={styles.first} data-hero-first>{first}</div>
      <div ref={secondScene} className={styles.second} data-hero-second>{children}</div>
    </div>
  );
}
