"use client";

import { Children, useEffect, useId, useRef, useState, type ReactNode } from "react";
import styles from "./contest-carousel.module.css";

export function ContestCarousel({ children }: { children: ReactNode }) {
  const track = useRef<HTMLDivElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const id = useId();
  const count = Children.count(children);
  const [active, setActive] = useState(0);
  const nearest = (element: HTMLDivElement) => Array.from(element.children).reduce((best, child, index, all) =>
    Math.abs((child as HTMLElement).offsetLeft - element.scrollLeft) < Math.abs((all[best] as HTMLElement).offsetLeft - element.scrollLeft) ? index : best, 0);
  useEffect(() => {
    const element = track.current;
    if (!element) return;
    root.current?.setAttribute("data-ready", "true");
    const update = () => setActive(nearest(element));
    element.addEventListener("scroll", update, { passive: true });
    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => { element.removeEventListener("scroll", update); observer.disconnect(); };
  }, []);
  const go = (index: number) => {
    const element = track.current;
    const child = element?.children[Math.max(0, Math.min(count - 1, index))] as HTMLElement | undefined;
    if (!element || !child) return;
    element.scrollTo({ left: child.offsetLeft, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  };
  return <div className={styles.carousel} ref={root}>
    <div className={styles.toolbar}><p>横にスクロールして、挑戦の記録を見る <span aria-hidden="true">→</span></p><div className={styles.controls}>
      <button type="button" aria-label="前の活動" aria-controls={id} disabled={active === 0} onClick={() => go(active - 1)}>←</button>
      <span aria-live="polite" aria-atomic="true">{String(active + 1).padStart(2, "0")} / {String(count).padStart(2, "0")}</span>
      <button type="button" aria-label="次の活動" aria-controls={id} disabled={active === count - 1} onClick={() => go(active + 1)}>→</button>
    </div></div>
    <div id={id} ref={track} className={styles.track} role="region" aria-label="コンテストへの挑戦" tabIndex={0} onKeyDown={event => {
      if (event.target !== event.currentTarget) return;
      const current = nearest(event.currentTarget);
      const target = { ArrowLeft: current - 1, ArrowRight: current + 1, Home: 0, End: count - 1 }[event.key];
      if (target === undefined) return;
      event.preventDefault(); go(target);
    }}>{Children.map(children, (child, index) => <div className={styles.slide} role="group" aria-label={`${index + 1} / ${count}`}>{child}</div>)}</div>
  </div>;
}
