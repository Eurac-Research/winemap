"use client";

import { useId } from "react";
import { Marker, useMap } from "react-map-gl/maplibre";

import styles from "./analogs.module.css";

export interface AnalogMapPoint {
  id: string;
  name: string;
  coordinates: [number, number];
  rank?: number;
}
export function AnalogMapOverlay({
  reference,
  matches,
  selectedId,
  animate,
  onSelect,
}: {
  reference: AnalogMapPoint;
  matches: AnalogMapPoint[];
  selectedId: string | null;
  animate: boolean;
  onSelect: (id: string) => void;
}) {
  const { current: map } = useMap();
  const arrowId = useId().replace(/:/g, "");
  const start = map?.project(reference.coordinates);
  return (
    <>
      <svg className={styles.connections} aria-hidden="true">
        <defs>
          <marker
            id={arrowId}
            viewBox="0 0 10 10"
            refX="10"
            refY="5"
            markerWidth="7"
            markerHeight="7"
            orient="auto-start-reverse"
          >
            <path d="M 0 0 L 10 5 L 0 10 z" fill="context-stroke" />
          </marker>
        </defs>
        {start &&
          matches.map((match, index) => {
            const end = map!.project(match.coordinates);
            const dx = end.x - start.x,
              dy = end.y - start.y;
            const length = Math.hypot(dx, dy);
            if (length < 1) return null;
            const x = end.x - (dx / length) * 20,
              y = end.y - (dy / length) * 20;
            return (
              <path
                key={match.id}
                d={`M ${start.x} ${start.y} Q ${(start.x + x) / 2 - dy * 0.16} ${(start.y + y) / 2 + dx * 0.16} ${x} ${y}`}
                pathLength="1"
                fill="none"
                stroke="#2563eb"
                strokeWidth={selectedId === match.id ? 3 : 1.5}
                opacity={selectedId === match.id ? 1 : 0.35}
                markerEnd={`url(#${arrowId})`}
                className={animate ? styles.reveal : undefined}
                style={{ animationDelay: `${index * 100}ms` }}
              />
            );
          })}
      </svg>
      <Marker
        longitude={reference.coordinates[0]}
        latitude={reference.coordinates[1]}
      >
        <span
          className={styles.referenceMarker}
          title={`Reference: ${reference.name}`}
          aria-label={`Reference PDO: ${reference.name}`}
        >
          R
        </span>
      </Marker>
      {matches.map((match) => (
        <Marker
          key={match.id}
          longitude={match.coordinates[0]}
          latitude={match.coordinates[1]}
        >
          <button
            className={styles.matchMarker}
            data-selected={selectedId === match.id}
            aria-pressed={selectedId === match.id}
            title={`Analog ${match.rank}: ${match.name}`}
            aria-label={`Explore analog ${match.rank}: ${match.name}`}
            onClick={(event) => {
              event.stopPropagation();
              onSelect(match.id);
            }}
          >
            {match.rank}
          </button>
        </Marker>
      ))}
    </>
  );
}
