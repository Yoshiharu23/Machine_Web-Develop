"use client";
import { useEffect, useRef } from "react";
import styles from "./auth-shell.module.css";

export function AuthFeedback({ message }: { message: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  useEffect(() => { ref.current?.focus(); }, [message]);
  return <p ref={ref} role="status" tabIndex={-1} className={styles.message}>{message}</p>;
}
