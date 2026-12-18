"use client";

import { useId, useState, type ReactNode } from "react";
import {
  ArrowLeftRight,
  ChevronDown,
  Grape,
  LocateFixed,
  MapPin,
  Sprout,
} from "lucide-react";

import {
  formatPdoNumber,
  PDO_NOT_RECORDED,
  type PdoProfileModel,
} from "./pdo-profile";
import styles from "./PdoComparison.module.css";
import { PdoIconButton } from "./PdoIconButton";
import { PdoPdfExport } from "./PdoPdfExport";
import profileStyles from "./PdoProfile.module.css";

export const PDO_COMPARISON_COLORS = ["#f59e0b", "#2563eb"] as const;
export type PdoComparisonSide = 0 | 1;

/** Extra sections can display climate values, units, periods and scenarios.
 * Values are supplied by the caller; comparison never calculates differences.
 */
export interface PdoComparisonSection {
  id: string;
  title: string;
  description?: string;
  icon?: ReactNode;
  position?: "top";
  layout?: "compact";
  rows: {
    id: string;
    label: string;
    values: readonly [
      ReactNode | readonly string[],
      ReactNode | readonly string[],
    ];
  }[];
}

function ComparisonRow({
  row,
  profiles,
}: {
  row: PdoComparisonSection["rows"][number];
  profiles: readonly [PdoProfileModel, PdoProfileModel];
}) {
  const [expanded, setExpanded] = useState(false);
  const id = useId();
  const long = row.values.some(
    (value) => Array.isArray(value) && value.length > 6,
  );
  return (
    <div className={styles.row}>
      <h5 className={styles.rowLabel}>{row.label}</h5>
      <div id={id} className={styles.values}>
        {row.values.map((value, side) => (
          <div key={side} className={styles.value}>
            <span className={styles.mobileName}>
              {side === 0 ? "A" : "B"} · {profiles[side].name}
            </span>
            {Array.isArray(value) ? (
              <>
                <span className={profileStyles.count}>
                  {formatPdoNumber(value.length)} entries
                </span>
                {value.length ? (
                  <ul className={profileStyles.tags}>
                    {(expanded ? value : value.slice(0, 6)).map(
                      (item, index) => (
                        <li key={index}>{item}</li>
                      ),
                    )}
                  </ul>
                ) : (
                  <p className={`${profileStyles.missing} ${styles.emptyList}`}>
                    {PDO_NOT_RECORDED}
                  </p>
                )}
              </>
            ) : (
              (value ?? (
                <span className={profileStyles.missing}>
                  {PDO_NOT_RECORDED}
                </span>
              ))
            )}
          </div>
        ))}
      </div>
      {long && (
        <button
          type="button"
          className={profileStyles.textButton}
          aria-expanded={expanded}
          aria-controls={id}
          onClick={() => setExpanded(!expanded)}
        >
          {expanded ? "Show fewer" : "Show all for both PDOs"}
          <ChevronDown
            size={14}
            aria-hidden="true"
            className={expanded ? profileStyles.rotated : undefined}
          />
        </button>
      )}
    </div>
  );
}

export function PdoComparison({
  profiles,
  additionalSections = [],
  onChange,
  columnHeaders,
  onShowOnMap,
}: {
  profiles: readonly [PdoProfileModel, PdoProfileModel];
  additionalSections?: readonly PdoComparisonSection[];
  onChange?: (side: PdoComparisonSide) => void;
  columnHeaders?: readonly [ReactNode, ReactNode];
  onShowOnMap?: (side: PdoComparisonSide) => void;
}) {
  const metric = (profile: PdoProfileModel, id: string) => {
    const item = profile.production.find((entry) => entry.id === id);
    return item?.value != null ? (
      <span className={profileStyles.metricValue}>
        {formatPdoNumber(item.value)}
        <span className={profileStyles.unit}>{item.unit}</span>
      </span>
    ) : null;
  };
  const sections: PdoComparisonSection[] = [
    {
      id: "identity",
      title: "Wine regions",
      rows: [
        {
          id: "country",
          label: "Country",
          values: [profiles[0].country, profiles[1].country],
        },
        {
          id: "categories",
          label: "Wine types",
          values: [profiles[0].categories, profiles[1].categories],
        },
      ],
    },
    {
      id: "production",
      title: "Production requirements",
      icon: <Sprout size={18} />,
      rows: [
        ...profiles[0].production.map((item) => ({
          id: item.id,
          label: item.label,
          values: [
            metric(profiles[0], item.id),
            metric(profiles[1], item.id),
          ] as const,
        })),
        {
          id: "irrigation",
          label: "Irrigation",
          values: [profiles[0].irrigation, profiles[1].irrigation],
        },
      ],
    },
    {
      id: "varieties",
      title: "Grape varieties",
      icon: <Grape size={18} />,
      rows: [
        {
          id: "oiv",
          label: "OIV varieties",
          values: [profiles[0].varietiesOiv, profiles[1].varietiesOiv],
        },
        {
          id: "other",
          label: "Other varieties",
          values: [profiles[0].otherVarieties, profiles[1].otherVarieties],
        },
      ],
    },
    {
      id: "geography",
      title: "Geographic coverage",
      icon: <MapPin size={18} />,
      rows: [
        {
          id: "municipalities",
          label: "Municipalities",
          values: [profiles[0].municipalities, profiles[1].municipalities],
        },
      ],
    },
    ...additionalSections.filter((section) => section.position !== "top"),
    {
      id: "registration",
      title: "Registration & sources",
      rows: [
        {
          id: "date",
          label: "Registered",
          values: [profiles[0].registration, profiles[1].registration],
        },
        {
          id: "amendment",
          label: "Amendment",
          values: [profiles[0].amendment, profiles[1].amendment],
        },
        {
          id: "source",
          label: "Source",
          values: profiles.map((profile) =>
            profile.sourceUrl ? (
              <a
                key={profile.id}
                href={profile.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={profileStyles.textButton}
              >
                View record in eAmbrosia
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
            ) : null,
          ) as [ReactNode, ReactNode],
        },
      ],
    },
  ];
  const renderSection = (section: PdoComparisonSection) => (
    <section key={section.id} className={profileStyles.section}>
      <h4 className={profileStyles.sectionTitle}>
        {section.icon}
        {section.title}
      </h4>
      {section.description && (
        <p className={profileStyles.missing}>{section.description}</p>
      )}
      {section.layout === "compact" ? (
        <div className={styles.compactColumns}>
          {profiles.map((profile, side) => (
            <table key={side} className={styles.compactTable}>
              <caption className="sr-only">
                {section.title} · {profile.name}
              </caption>
              <tbody>
                {section.rows.map((row) => {
                  const value = row.values[side];
                  return (
                    <tr key={row.id}>
                      <th scope="row">{row.label}</th>
                      <td>
                        {Array.isArray(value)
                          ? value.join(", ")
                          : (value ?? (
                              <span className={profileStyles.missing}>
                                {PDO_NOT_RECORDED}
                              </span>
                            ))}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          ))}
        </div>
      ) : (
        section.rows.map((row) => (
          <ComparisonRow
            key={profiles[0].id + profiles[1].id + row.id}
            row={row}
            profiles={profiles}
          />
        ))
      )}
    </section>
  );
  return (
    <article className={styles.comparison} aria-label="PDO comparison">
      {columnHeaders && (
        <div className={styles.names}>
          {columnHeaders.map((header, side) => (
            <div key={side}>{header}</div>
          ))}
        </div>
      )}
      <div className={styles.names}>
        {profiles.map((profile, side) => (
          <div key={side} className={styles.actions}>
            {onChange && (
              <PdoIconButton
                label={`Change PDO ${side === 0 ? "A" : "B"}`}
                onClick={() => onChange(side as PdoComparisonSide)}
              >
                <ArrowLeftRight size={16} aria-hidden="true" />
              </PdoIconButton>
            )}
            <PdoPdfExport key={profile.id} profile={profile} />
            {onShowOnMap && (
              <PdoIconButton
                label={`Zoom to ${profile.name}`}
                onClick={() => onShowOnMap(side as PdoComparisonSide)}
              >
                <LocateFixed size={16} aria-hidden="true" />
              </PdoIconButton>
            )}
          </div>
        ))}
      </div>
      <div className={styles.stickyHeader}>
        <div className={styles.names}>
          {profiles.map((profile, side) => (
            <div key={side}>
              <span className={styles.nameLabel}>Name:</span>
              <h3>{profile.name}</h3>
              <p className={profileStyles.identifier}>{profile.id}</p>
            </div>
          ))}
        </div>
      </div>
      {additionalSections
        .filter((section) => section.position === "top")
        .map(renderSection)}
      {sections.map(renderSection)}
    </article>
  );
}
