export interface AnalogMatch {
  candidate_id: string;
  rank: number;
  distance: number;
}
export interface AnalogSettings {
  scenario: string;
  period: string;
  count: number;
}
export interface AnalogData {
  schema_version: number;
  analogs: Record<string, Record<string, Record<string, AnalogMatch[]>>>;
  climate: Record<
    string,
    Record<string, Record<string, Record<string, number | null>>>
  >;
  metadata: {
    baseline: { scenario: string; period: string };
    indicators: Record<string, { label: string; unit: string }>;
  };
}
export const scenarioLabel = (scenario: string) =>
  ({ ssp370: "SSP3-7.0", ssp585: "SSP5-8.5" })[scenario] ?? scenario;

// Rankings are supplied by the dataset: reference future → candidate baseline.
// Distances are not percentages; no undocumented similarity transform is applied.
export function rankAnalogs(
  data: AnalogData,
  reference: string,
  settings: AnalogSettings,
  availableIds: ReadonlySet<string>,
) {
  const seen = new Set<string>();
  return [
    ...(data.analogs[settings.scenario]?.[settings.period]?.[reference] ?? []),
  ]
    .filter(
      (match) =>
        match.candidate_id !== reference &&
        availableIds.has(match.candidate_id) &&
        Number.isFinite(match.distance) &&
        match.distance >= 0,
    )
    .sort(
      (a, b) =>
        a.rank - b.rank ||
        a.distance - b.distance ||
        a.candidate_id.localeCompare(b.candidate_id),
    )
    .filter((match) => {
      if (seen.has(match.candidate_id)) return false;
      seen.add(match.candidate_id);
      return true;
    })
    .slice(0, Math.max(0, Math.floor(settings.count)));
}
export function climateValues(
  data: AnalogData,
  reference: string,
  candidate: string,
  settings: AnalogSettings,
) {
  const baseline = data.metadata.baseline;
  return [
    data.climate[settings.scenario]?.[settings.period]?.[reference],
    data.climate[baseline.scenario]?.[baseline.period]?.[candidate],
  ] as const;
}
