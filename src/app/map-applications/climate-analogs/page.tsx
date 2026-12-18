"use client";

import { useMemo, useRef, useState } from "react";
import { BASEMAPS } from "@/content/maps/basemaps";
import {
  NavigationControl,
  Map as ReactMap,
  ScaleControl,
  type MapRef,
} from "react-map-gl/maplibre";

import {
  AnalogMapOverlay,
  type AnalogMapPoint,
} from "@/components/climate-analogs/AnalogMapOverlay";
import {
  climateValues,
  rankAnalogs,
  scenarioLabel,
  type AnalogSettings,
} from "@/components/climate-analogs/analogs";
import styles from "@/components/climate-analogs/analogs.module.css";
import { useAnalogData } from "@/components/climate-analogs/useAnalogData";
import { MapApplicationNavigation } from "@/components/maps/MapApplicationNavigation";
import { MapLayerControl } from "@/components/maps/MapLayerControl";
import { buildPdoProfile } from "@/components/pdo-app/pdo-profile";
import {
  PdoComparison,
  type PdoComparisonSection,
} from "@/components/pdo-app/PdoComparison";
import { PdoComparisonPicker } from "@/components/pdo-app/PdoComparisonPicker";
import { PdoLayers } from "@/components/pdo-app/PdoLayers";
import { PdoMapHoverTooltip } from "@/components/pdo-app/PdoMapHoverTooltip";
import { PdoMapLayout } from "@/components/pdo-app/PdoMapLayout";
import { PdoProfile } from "@/components/pdo-app/PdoProfile";
import { PdoResultsList } from "@/components/pdo-app/PdoResultsList";
import { PdoSidebarShell } from "@/components/pdo-app/PdoSidebarShell";
import { usePdoAreas } from "@/components/pdo-app/usePdoAreas";
import { usePdoData } from "@/components/pdo-app/usePdoData";
import { usePdoMapHover } from "@/components/pdo-app/usePdoMapHover";

import "maplibre-gl/dist/maplibre-gl.css";

import { AnalogSettingsForm } from "@/components/climate-analogs/AnalogSettingsForm";

export default function ClimateAnalogsPage() {
  const mapRef = useRef<MapRef>(null);
  const {
    pdoData,
    countryOptions,
    pointFeatureByPdoId,
    loadError,
    isLoadingData,
  } = usePdoData();
  const { areas, boundsById, areaError } = usePdoAreas();
  const { data, error } = useAnalogData();
  const { hoverInfo, getPdoNameById, onHover, clearHover } =
    usePdoMapHover(pdoData);
  const [referenceId, setReferenceId] = useState<string | null>(null);
  const [settings, setSettings] = useState<AnalogSettings>({
    scenario: "ssp370",
    period: "2041-2070",
    count: 5,
  });
  const [revealed, setRevealed] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [candidates, setCandidates] = useState<string[]>([]);
  const [basemapId, setBasemapId] = useState("light");
  const [mapError, setMapError] = useState<string | null>(null);
  const [viewState, setViewState] = useState({
    longitude: 14,
    latitude: 46.6,
    zoom: 3.6,
  });
  const played = useRef(new Set<string>());
  const [reveal, setReveal] = useState({ key: "", animate: false });
  const records = useMemo(
    () => new Map(pdoData.map((record) => [record.pdoid, record])),
    [pdoData],
  );
  const ids = useMemo(() => new Set(records.keys()), [records]);
  const ranked = useMemo(
    () =>
      data && referenceId ? rankAnalogs(data, referenceId, settings, ids) : [],
    [data, referenceId, settings, ids],
  );
  const matches = revealed ? ranked : [];
  const reference = referenceId ? records.get(referenceId) : null;
  const selected = selectedId ? records.get(selectedId) : null;
  const profile = reference ? buildPdoProfile(reference, countryOptions) : null;
  const selectedProfile = selected
    ? buildPdoProfile(selected, countryOptions)
    : null;
  const selectedIndex = matches.findIndex(
    (match) => match.candidate_id === selectedId,
  );
  const basemap = BASEMAPS.find((item) => item.id === basemapId) ?? BASEMAPS[0];

  function point(id: string): AnalogMapPoint | null {
    const geometry = pointFeatureByPdoId.get(id)?.geometry;
    const bounds = boundsById.get(id);
    const coordinates: [number, number] | null =
      geometry?.type === "Point"
        ? [geometry.coordinates[0], geometry.coordinates[1]]
        : bounds
          ? [(bounds[0] + bounds[2]) / 2, (bounds[1] + bounds[3]) / 2]
          : null;
    return coordinates
      ? { id, name: records.get(id)?.pdoname ?? id, coordinates }
      : null;
  }
  function fitIds(pdoIds: string[]) {
    const bounds = pdoIds.flatMap((id) => {
      const area = boundsById.get(id);
      const location = point(id);
      return area
        ? [area]
        : location
          ? [[...location.coordinates, ...location.coordinates]]
          : [];
    });
    if (!bounds.length) return;
    mapRef.current?.fitBounds(
      [
        [
          Math.min(...bounds.map((b) => b[0])),
          Math.min(...bounds.map((b) => b[1])),
        ],
        [
          Math.max(...bounds.map((b) => b[2])),
          Math.max(...bounds.map((b) => b[3])),
        ],
      ],
      { padding: 65, maxZoom: 10, duration: 0 },
    );
  }
  function chooseReference(id: string) {
    setReferenceId(id);
    setSelectedId(null);
    setRevealed(false);
    setCandidates([]);
    fitIds([id]);
  }
  function changeSettings(next: AnalogSettings) {
    setSettings(next);
    setRevealed(false);
    setSelectedId(null);
    setCandidates([]);
  }
  function revealMatches() {
    if (!referenceId) return;
    const key = JSON.stringify([referenceId, settings]);
    setReveal({ key, animate: !played.current.has(key) });
    played.current.add(key);
    setRevealed(true);
    setSelectedId(null);
    fitIds([referenceId, ...ranked.map((match) => match.candidate_id)]);
  }
  const referencePoint = referenceId ? point(referenceId) : null;
  const matchPoints = matches.flatMap((match) => {
    const location = point(match.candidate_id);
    return location ? [{ ...location, rank: match.rank }] : [];
  });
  const sections: PdoComparisonSection[] = [];
  if (data && referenceId && selectedId) {
    const values = climateValues(data, referenceId, selectedId, settings);
    sections.push({
      id: "climate",
      title: "Climate indicators",
      description:
        "Reference future climate alongside the analog’s historical baseline.",
      rows: [
        {
          id: "period",
          label: "Period",
          values: [settings.period, data.metadata.baseline.period],
        },
        {
          id: "scenario",
          label: "Scenario",
          values: [
            scenarioLabel(settings.scenario),
            data.metadata.baseline.scenario,
          ],
        },
        ...Object.entries(data.metadata.indicators).map(([id, indicator]) => ({
          id,
          label: indicator.label,
          values: values.map((value) => {
            const number = value?.[id === "hi" ? "huglin" : id];
            return number != null && Number.isFinite(number)
              ? `${number.toFixed(1)} ${indicator.unit}`
              : null;
          }) as [string | null, string | null],
        })),
      ],
    });
  }
  const selectionHeader = (
    <div className={styles.selection}>
      <div className={styles.cycle}>
        <button
          className={styles.button}
          disabled={selectedIndex <= 0}
          onClick={() => setSelectedId(matches[selectedIndex - 1].candidate_id)}
        >
          ‹ Previous
        </button>
        <span aria-live="polite">
          · Analog {selectedIndex + 1} of {matches.length} ·
        </span>
        <button
          className={styles.button}
          disabled={selectedIndex >= matches.length - 1}
          onClick={() => setSelectedId(matches[selectedIndex + 1].candidate_id)}
        >
          Next ›
        </button>
      </div>
      <select
        aria-label="Select analog"
        value={selectedId ?? ""}
        onChange={(event) => setSelectedId(event.target.value)}
      >
        {matches.map((match) => (
          <option key={match.candidate_id} value={match.candidate_id}>
            {match.rank}. {records.get(match.candidate_id)?.pdoname} ·{" "}
            {match.candidate_id}
          </option>
        ))}
      </select>
      {selectedIndex >= 0 && (
        <p>
          Rank {matches[selectedIndex].rank} · Climate distance{" "}
          {matches[selectedIndex].distance.toFixed(3)} (lower is closer)
        </p>
      )}
    </div>
  );

  const top = (
    <div className={styles.workflow}>
      <h1>Climate analogs</h1>
      <p>Which PDOs today resemble this PDO’s future climate?</p>
      <p>
        “Today” uses the historical baseline{" "}
        {data?.metadata.baseline.period ?? "1981–2010"}.
      </p>
      {!reference ? (
        <>
          <h2>1. Select the reference PDO</h2>
          <PdoComparisonPicker
            label="Search reference PDO"
            options={pdoData.map((record) => ({
              value: record.pdoid,
              label: `${record.pdoname} · ${record.country} · ${record.pdoid}`,
            }))}
            onSelect={chooseReference}
          />
        </>
      ) : (
        <>
          <div className={styles.pinned}>
            <strong>Reference: {reference.pdoname}</strong>
            <p>{reference.pdoid} · pinned on map as R</p>
          </div>
          <button
            className={styles.button}
            onClick={() => {
              setReferenceId(null);
              setRevealed(false);
              setSelectedId(null);
              setCandidates([]);
            }}
          >
            Change reference PDO
          </button>
          <h2>2. Choose analysis settings</h2>
          <AnalogSettingsForm
            data={data}
            settings={settings}
            onChange={changeSettings}
          />
          <button
            className={styles.button}
            disabled={!data || !!error || revealed}
            onClick={revealMatches}
          >
            3. Reveal ranked analogs
          </button>
        </>
      )}
      {(error || loadError) && <p role="alert">{error ?? loadError}</p>}
      {((!data && !error) || isLoadingData) && (
        <p role="status">Loading climate and PDO data…</p>
      )}
    </div>
  );

  const body = (
    <div className={styles.workflow}>
      {candidates.length > 1 && (
        <PdoResultsList
          title="Overlapping PDOs"
          summary="Choose a region"
          items={pdoData.filter((record) => candidates.includes(record.pdoid))}
          onSelect={(id) => {
            if (referenceId) setSelectedId(id);
            else chooseReference(id);
            setCandidates([]);
          }}
        />
      )}
      {revealed && (
        <>
          <p role="status">
            {matches.length
              ? `${matches.length} analogs · ${settings.period} · ${scenarioLabel(settings.scenario)}`
              : "No analogs are available for this reference and these settings."}
          </p>
          <p>
            Ranked by the supplied climate distance; lower is closer. Select a
            match to compare.
          </p>
          <ol className={styles.results}>
            {matches.map((match) => (
              <li key={match.candidate_id}>
                <button
                  className={styles.result}
                  aria-pressed={selectedId === match.candidate_id}
                  onClick={() => setSelectedId(match.candidate_id)}
                >
                  <strong>
                    {match.rank}. {records.get(match.candidate_id)?.pdoname}
                  </strong>{" "}
                  · {records.get(match.candidate_id)?.country}
                  <br />
                  Climate distance {match.distance.toFixed(3)}
                </button>
              </li>
            ))}
          </ol>
        </>
      )}
      {profile && selectedProfile ? (
        <>
          <button className={styles.button} onClick={() => setSelectedId(null)}>
            Back to ranked analogs
          </button>
          <PdoComparison
            profiles={[profile, selectedProfile]}
            columnHeaders={[
              <div key="reference" className={styles.pinned}>
                Reference PDO · future climate
              </div>,
              selectionHeader,
            ]}
            additionalSections={sections}
          />
        </>
      ) : (
        profile && (
          <PdoProfile
            key={profile.id}
            profile={profile}
            onShowOnMap={() => fitIds([profile.id])}
          />
        )
      )}
    </div>
  );

  return (
    <>
      <PdoMapLayout
        expandedSidebar={!!selectedProfile}
        className="top-[calc(var(--top-nav-height)+3.5rem)] sm:left-14 sm:top-[var(--top-nav-height)]"
        sidebar={<PdoSidebarShell top={top} body={body} />}
        map={
          <div className="relative h-full w-full">
            <ReactMap
              ref={mapRef}
              {...viewState}
              onMove={(event) => setViewState(event.viewState)}
              onResize={() => setViewState((current) => ({ ...current }))}
              mapStyle={basemap.style}
              style={{ width: "100%", height: "100%" }}
              interactiveLayerIds={["pdo-area"]}
              onLoad={() => setMapError(null)}
              onError={() =>
                setMapError(
                  "Some map resources could not be loaded. Try another basemap.",
                )
              }
              onMouseMove={onHover}
              onMouseLeave={clearHover}
              cursor={hoverInfo ? "pointer" : "grab"}
              onClick={(event) => {
                const clicked = [
                  ...new Set(
                    (event.features ?? []).map((feature) =>
                      String(feature.properties?.pdoid ?? ""),
                    ),
                  ),
                ].filter(
                  (id) =>
                    records.has(id) &&
                    (!referenceId ||
                      matches.some((match) => match.candidate_id === id)),
                );
                if (clicked.length > 1) setCandidates(clicked);
                else if (clicked.length === 1) {
                  if (referenceId) setSelectedId(clicked[0]);
                  else chooseReference(clicked[0]);
                  setCandidates([]);
                }
              }}
            >
              <PdoLayers
                areas={areas}
                visibleIds={
                  revealed
                    ? [
                        referenceId!,
                        ...matches.map((match) => match.candidate_id),
                      ]
                    : null
                }
                selectedId={referenceId}
                secondarySelectedId={selectedId}
                color={[
                  "case",
                  ["==", ["get", "pdoid"], referenceId ?? ""],
                  "#f59e0b",
                  ["==", ["get", "pdoid"], selectedId ?? ""],
                  "#2563eb",
                  "#94a3b8",
                ]}
              />
              {referencePoint && (
                <AnalogMapOverlay
                  key={reveal.key}
                  reference={referencePoint}
                  matches={matchPoints}
                  selectedId={selectedId}
                  animate={reveal.animate}
                  onSelect={setSelectedId}
                />
              )}
              <NavigationControl position="bottom-right" />
              <ScaleControl position="bottom-right" />
            </ReactMap>
            <div className="absolute left-6 top-3 z-20">
              <MapLayerControl
                basemaps={BASEMAPS}
                selectedBasemapId={basemap.id}
                onBasemapChange={(id) => {
                  setBasemapId(id);
                  setMapError(null);
                }}
              />
            </div>
            <div
              className="absolute bottom-8 left-3 max-w-xs rounded bg-[var(--surface)] p-2 text-sm"
              role="status"
            >
              {areaError ??
                mapError ??
                (!areas
                  ? "Loading PDO boundaries…"
                  : reference
                    ? "R / amber: reference · blue: selected analog · pale blue: other matches"
                    : "Select a PDO to pin your reference.")}
            </div>
            {hoverInfo && (
              <PdoMapHoverTooltip
                hoverInfo={hoverInfo}
                getPdoNameById={getPdoNameById}
              />
            )}
          </div>
        }
      />
      <MapApplicationNavigation activeHref="/map-applications/climate-analogs" />
    </>
  );
}
