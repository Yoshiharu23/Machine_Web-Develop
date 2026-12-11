"use client";

import { useEffect, useRef, type ReactNode } from "react";
import styles from "./hero-sequence.module.css";

/** Native scrolling: keep the first scene behind the second without capturing wheel/touch input. */
export function HeroSequence({ first, children }: { first: ReactNode; children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const firstScene = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = root.current;
    const scene = firstScene.current;
    if (!element || !scene || !("ResizeObserver" in window)) return;
    // Tall scenes remain fully readable before they stick, including on small screens and at zoom.
    const measure = () => {
      element.style.setProperty("--first-top", `${Math.min(0, window.innerHeight - scene.offsetHeight)}px`);
      element.dataset.ready = "true";
    };
    const observer = new ResizeObserver(measure);
    observer.observe(scene);
    window.addEventListener("resize", measure);
    measure();
    return () => { observer.disconnect(); window.removeEventListener("resize", measure); };
  }, []);
  return <div ref={root} className={styles.sequence}>
    <div ref={firstScene} className={styles.first} data-hero-first>{first}<p className={styles.scrollCue} aria-hidden="true"><span>01 / 02</span> SCROLL TO NEXT <span>↓</span></p></div>
    <div className={styles.second} data-hero-second>{children}</div>
  </div>;
}
