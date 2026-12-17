"use client";

import { useId, useState } from "react";
import {
  ChevronDown,
  Droplets,
  ExternalLink,
  GitCompare,
  Grape,
  MapPin,
  Sprout,
} from "lucide-react";

import {
  formatPdoNumber,
  PDO_NOT_RECORDED,
  type PdoProfileModel,
} from "./pdo-profile";
import { PdoIconButton } from "./PdoIconButton";
import { PdoPdfExport } from "./PdoPdfExport";
import styles from "./PdoProfile.module.css";

function ProfileList({
  title,
  items,
}: {
  title: string;
  items: readonly string[];
}) {
  const [expanded, setExpanded] = useState(false);
  const id = useId();
  const long = items.length > 6;
  const visible = expanded ? items : items.slice(0, 6);
  return (
    <div className={styles.listGroup}>
      <div className={styles.listHeading}>
        <h4>{title}</h4>
        {items.length > 0 && (
          <span className={styles.count}>{formatPdoNumber(items.length)}</span>
        )}
      </div>
      {items.length === 0 ? (
        <p className={styles.missing}>{PDO_NOT_RECORDED}</p>
      ) : (
        <>
          <div id={id}>
            <ul className={styles.tags}>
              {visible.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
          {long && (
            <button
              type="button"
              className={styles.textButton}
              aria-expanded={expanded}
              aria-controls={id}
              onClick={() => {
                setExpanded(!expanded);
              }}
            >
              {expanded
                ? "Show fewer"
                : `Show all ${formatPdoNumber(items.length)}`}
              <ChevronDown
                size={14}
                aria-hidden="true"
                className={expanded ? styles.rotated : undefined}
              />
            </button>
          )}
        </>
      )}
    </div>
  );
}

export function PdoProfile({
  profile,
  onShowOnMap,
  onCompare,
}: {
  profile: PdoProfileModel;
  onShowOnMap?: () => void;
  onCompare?: () => void;
}) {
  const headingId = useId();
  return (
    <article className={styles.profile} aria-labelledby={headingId}>
      <div className={styles.profileActions}>
        <PdoPdfExport key={profile.id} profile={profile} />
        {onCompare && (
          <PdoIconButton label="Compare PDO" onClick={onCompare}>
            <GitCompare size={16} aria-hidden="true" />
          </PdoIconButton>
        )}
      </div>
      <header className={styles.hero}>
        <p className={styles.eyebrow}>Protected designation of origin</p>
        <p className={styles.identifier}>{profile.id}</p>
        <h3 id={headingId}>{profile.name}</h3>
        <p className={styles.country}>
          <MapPin size={15} aria-hidden="true" />
          {profile.country}
        </p>
        <ul className={styles.categories} aria-label="Wine categories">
          {profile.categories.map((category) => (
            <li key={category}>{category}</li>
          ))}
        </ul>
      </header>

      <section className={styles.section}>
        <h4 className={styles.sectionTitle}>
          <Sprout size={18} aria-hidden="true" />
          Production requirements
        </h4>
        <dl className={styles.metrics}>
          {profile.production.map((metric) => (
            <div className={styles.metric} key={metric.id}>
              <dt>{metric.label}</dt>
              <dd
                className={
                  metric.value === null ? styles.missing : styles.metricValue
                }
              >
                {metric.value === null ? (
                  PDO_NOT_RECORDED
                ) : (
                  <>
                    {formatPdoNumber(metric.value)}
                    <span className={styles.unit}>{metric.unit}</span>
                  </>
                )}
              </dd>
            </div>
          ))}
          <div className={styles.metric}>
            <dt>
              <Droplets size={14} aria-hidden="true" />
              Irrigation
            </dt>
            <dd className={profile.irrigation ? styles.status : styles.missing}>
              {profile.irrigation ?? PDO_NOT_RECORDED}
            </dd>
          </div>
        </dl>
      </section>

      <section className={styles.section}>
        <h4 className={styles.sectionTitle}>
          <Grape size={18} aria-hidden="true" />
          Grape varieties
        </h4>
        <ProfileList
          key={profile.id + "-oiv"}
          title="OIV varieties"
          items={profile.varietiesOiv}
        />
        <ProfileList
          key={profile.id + "-other"}
          title="Other varieties"
          items={profile.otherVarieties}
        />
      </section>

      <section className={styles.section}>
        <div className={styles.sectionHeading}>
          <h4 className={styles.sectionTitle}>
            <MapPin size={18} aria-hidden="true" />
            Geographic coverage
          </h4>
          {onShowOnMap && (
            <button
              type="button"
              className={styles.textButton}
              onClick={onShowOnMap}
            >
              Show on map
            </button>
          )}
        </div>
        <ProfileList
          key={profile.id + "-municipalities"}
          title="Municipalities"
          items={profile.municipalities}
        />
      </section>

      <section className={styles.section}>
        <h4 className={styles.sectionTitle}>Registration & sources</h4>
        <dl className={styles.metadata}>
          <div>
            <dt>Registered</dt>
            <dd>{profile.registration ?? PDO_NOT_RECORDED}</dd>
          </div>
          <div>
            <dt>Amendment</dt>
            <dd>{profile.amendment ?? PDO_NOT_RECORDED}</dd>
          </div>
        </dl>
        {profile.sourceUrl && (
          <a
            className={styles.sourceLink}
            href={profile.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            View record in eAmbrosia
            <ExternalLink size={14} aria-hidden="true" />
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
        )}
      </section>
    </article>
  );
}
