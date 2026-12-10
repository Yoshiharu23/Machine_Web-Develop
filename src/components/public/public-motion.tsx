"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { usePathname } from "next/navigation";

/** Progressive enhancement: without JS or motion support all content stays visible. */
export function PublicMotion({ children, className }: { children: ReactNode; className: string }) {
  const root = useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  useEffect(() => {
    const element = root.current;
    if (!element || !("IntersectionObserver" in window) || !("animate" in Element.prototype)) return;
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const running = new Set<Animation>();
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        observer.unobserve(entry.target);
        if (preference.matches || entry.target.contains(document.activeElement)) continue;
        const animation = entry.target.animate(
          [{ opacity: 0, transform: "translateY(28px)" }, { opacity: 1, transform: "translateY(0)" }],
          { duration: 650, easing: "cubic-bezier(.2,.7,.2,1)" },
        );
        running.add(animation);
        animation.onfinish = () => running.delete(animation);
      }
    }, { threshold: 0.08 });
    const cancelMotion = () => { for (const animation of running) animation.cancel(); running.clear(); };
    const onPreferenceChange = () => { if (preference.matches) cancelMotion(); };
    const onFocus = () => cancelMotion();
    element.querySelectorAll("[data-reveal]").forEach((target) => observer.observe(target));
    preference.addEventListener("change", onPreferenceChange);
    element.addEventListener("focusin", onFocus);
    return () => {
      observer.disconnect(); cancelMotion();
      preference.removeEventListener("change", onPreferenceChange);
      element.removeEventListener("focusin", onFocus);
    };
  }, [pathname]);
  return <div ref={root} className={className}>{children}</div>;
}
