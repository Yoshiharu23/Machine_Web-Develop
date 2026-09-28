import type { ReactNode } from "react";
import styles from "./ui.module.css";

export function StatePanel({ title, children, label = "INFORMATION", heading = "h2" }: { title: string; children: ReactNode; label?: string; heading?: "h1" | "h2" }) {
  const Heading = heading;
  return <section className={styles.state} aria-label={title}>
    <p className="eyebrow">{label}</p><Heading>{title}</Heading>{children}
  </section>;
}
