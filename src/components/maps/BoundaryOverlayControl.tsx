"use client";

import { useId } from "react";
import type { BoundaryOverlay } from "@/content/maps/boundaries";

import styles from "./MapLayerControl.module.css";

export type ReferenceOverlay = Pick<BoundaryOverlay, "id" | "label"> & {
  disabled?: boolean;
  disabledHint?: string;
};

type Props = {
  overlays: readonly ReferenceOverlay[];
  visibleIds: readonly string[];
  onVisibilityChange: (id: string, visible: boolean) => void;
};

export function BoundaryOverlayControl({
  overlays,
  visibleIds,
  onVisibilityChange,
}: Props) {
  const hintId = useId();
  return (
    <fieldset className={styles.references}>
      <legend>Reference Areas</legend>
      <div className={styles.referenceList}>
        {overlays.map((overlay) => (
          <label
            key={overlay.id}
            className={styles.reference}
            aria-disabled={overlay.disabled}
            tabIndex={overlay.disabled ? 0 : undefined}
            aria-describedby={
              overlay.disabledHint ? `${hintId}-${overlay.id}` : undefined
            }
          >
            <input
              type="checkbox"
              disabled={overlay.disabled}
              checked={visibleIds.includes(overlay.id)}
              onChange={(event) =>
                onVisibilityChange(overlay.id, event.target.checked)
              }
              className="h-4 w-4 accent-[var(--foreground)]"
            />
            {/* <svg
              width="36"
              height="16"
              viewBox="0 0 36 16"
              aria-hidden="true"
              className="shrink-0"
            >
              <path
                d="M2 8H34"
                stroke="white"
                strokeWidth={overlay.width + 2}
              />
              <path
                d="M2 8H34"
                stroke={overlay.color}
                strokeWidth={overlay.width}
                strokeDasharray={overlay.dashArray
                  ?.map((length) => length * overlay.width)
                  .join(" ")}
              />
            </svg> */}
            <span>{overlay.label}</span>
            {overlay.disabledHint && (
              <span
                role="tooltip"
                id={`${hintId}-${overlay.id}`}
                className={styles.referenceHint}
              >
                {overlay.disabledHint}
              </span>
            )}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
