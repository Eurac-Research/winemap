"use client";

import type { ButtonHTMLAttributes, ReactNode } from "react";

import styles from "./PdoProfile.module.css";

export function PdoIconButton({
  label,
  children,
  ...props
}: {
  label: string;
  children: ReactNode;
} & Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children" | "aria-label">) {
  return (
    <button
      {...props}
      type="button"
      aria-label={label}
      className={`${styles.actionButton} ${styles.iconButton}`}
    >
      {children}
      <span className={styles.actionTooltip} aria-hidden="true">
        {label}
      </span>
    </button>
  );
}
