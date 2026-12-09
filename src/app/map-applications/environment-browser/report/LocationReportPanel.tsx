"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { getIndicatorsWithMapByApp } from "@/content/indicators";

import { locationReportTitle } from "./build-report";
import styles from "./report.module.css";
import { ReportContent } from "./ReportContent";
import { ReportSettings } from "./ReportSettings";
import { buildSamplingTargets } from "./sample-location";
import type { ReportLocation, ReportSelection } from "./types";
import { useLocationReport } from "./useLocationReport";
import { useReportPdfExport } from "./useReportPdfExport";

const indicators = getIndicatorsWithMapByApp("environment-browser");

export function LocationReportPanel({
  open,
  location,
  onClose,
}: {
  open: boolean;
  location: ReportLocation | null;
  onClose: () => void;
}) {
  const [selection, setSelection] = useState<ReportSelection>(() => ({
    indicatorIds: indicators.map((indicator) => indicator.id),
  }));
  const [retry, setRetry] = useState(0);
  const locationKey = location
    ? `${location.latitude},${location.longitude}`
    : "";
  const [namedLocation, setNamedLocation] = useState({ key: "", name: "" });
  const locationName =
    namedLocation.key === locationKey ? namedLocation.name : "";
  const closeRef = useRef<HTMLButtonElement>(null);
  const report = useLocationReport(open ? location : null, selection, retry);
  const pdfExport = useReportPdfExport();
  const targets = useMemo(
    () => buildSamplingTargets(indicators, selection),
    [selection],
  );
  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement;
    closeRef.current?.focus();
    return () => {
      if (previous instanceof HTMLElement && previous.isConnected)
        previous.focus();
    };
  }, [open]);
  if (!open) return null;
  const errors = report.samples.filter(
    (sample) => sample.status === "error",
  ).length;
  return (
    <aside
      id="location-report"
      className={styles.panel}
      aria-label="Location report"
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          event.stopPropagation();
          onClose();
        }
      }}
    >
      <header className={styles.header}>
        <div className={styles.settingsHeader}>
          <p className={styles.eyebrow}>Report settings</p>
          <button
            ref={closeRef}
            className={styles.closeButton}
            type="button"
            onClick={onClose}
            aria-label="Close location report"
          >
            x
          </button>
        </div>
        <p className={styles.muted}>Click the map to update the location.</p>
        <label className={styles.locationName}>
          Location name (optional)
          <input
            type="text"
            value={locationName}
            maxLength={100}
            disabled={!location}
            placeholder="e.g. South vineyard"
            onChange={(event) =>
              setNamedLocation({ key: locationKey, name: event.target.value })
            }
          />
        </label>
        <div>
          <ReportSettings
            indicators={indicators}
            selection={selection}
            onChange={setSelection}
          />
        </div>
        <div role="status" className={styles.status}>
          {report.status === "loading"
            ? `Sampling ${report.completed} of ${targets.length} layers…`
            : report.status === "error"
              ? report.error
              : `${report.completed} layers sampled${errors ? ` · ${errors} failed to load` : ""}`}
        </div>
        {report.status === "loading" && (
          <progress
            max={targets.length}
            value={report.completed}
            aria-label="Sampling progress"
          />
        )}
        {(errors > 0 || report.status === "error") && (
          <button type="button" onClick={() => setRetry((value) => value + 1)}>
            Retry failed layers
          </button>
        )}
      </header>
      <div className={styles.body}>
        <div className={styles.reportHeading}>
          <p className={styles.eyebrow}>WINEMAP Explorer</p>
          <div className={styles.settingsHeader}>
            <h2 id="location-report-title">
              {locationReportTitle(locationName)}
            </h2>
            <button
              type="button"
              disabled={
                report.status !== "complete" ||
                !report.report?.samples.length ||
                pdfExport.exporting
              }
              aria-busy={pdfExport.exporting}
              onClick={() => {
                if (report.status === "complete" && report.report) {
                  void pdfExport.exportPdf(
                    report.report,
                    indicators,
                    locationName,
                  );
                }
              }}
            >
              {pdfExport.exporting ? "Creating PDF…" : "Open PDF"}
            </button>
          </div>
          {pdfExport.error && (
            <p role="alert" className={styles.muted}>
              {pdfExport.error}
            </p>
          )}
          {pdfExport.result &&
            pdfExport.result.report === report.report &&
            pdfExport.result.locationName === locationName.trim() && (
              <p role="status" className={styles.pdfLinks}>
                PDF ready.{" "}
                <a
                  href={pdfExport.result.url}
                  onClick={() => pdfExport.retainUrl(pdfExport.result!.url)}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Open PDF
                </a>
                {" · "}
                <a
                  href={pdfExport.result.url}
                  onClick={() => pdfExport.retainUrl(pdfExport.result!.url)}
                  download="winemap-location-report.pdf"
                >
                  Download PDF
                </a>
              </p>
            )}
          <p className={styles.muted}>
            {location
              ? `${location.latitude.toFixed(5)}°, ${location.longitude.toFixed(5)}°`
              : "Select a location on the map"}
          </p>
        </div>
        {!location ? (
          <p className={styles.empty}>
            Click a location on the map to compare its climate, terrain and
            ecosystem indicators.
          </p>
        ) : !targets.length ? (
          <p className={styles.empty}>
            Choose at least one indicator condition.
          </p>
        ) : (
          <>
            <ReportContent
              indicators={indicators}
              targets={targets}
              samples={report.samples}
              loading={report.status === "loading"}
            />
            <p className={styles.muted}>
              Values describe raster cells at this point; source resolutions
              vary. Climate values summarize periods, and scenarios describe
              possible futures. Δ shows absolute change from the selected
              historical baseline in the indicator’s units.
            </p>
          </>
        )}
      </div>
    </aside>
  );
}
