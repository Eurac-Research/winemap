import type { VulnerabilityRecord } from "./useVulnerabilityData";

export interface PDORecord {
  vulnerability?: Omit<VulnerabilityRecord, "PDOid"> | null;
  country: string;
  pdoid: string;
  pdoname: string;
  registration: string | null;
  category: string;
  varietiesOiv: string | null;
  varieties: string | null;
  "max-yield-hl": number | null;
  "max-yield-kg": number | null;
  "min-planting-density": number | null;
  irrigation: string | null;
  amendment: string;
  pdoinfo: string;
  munic: string;
  "begin-lifes": string;
}

export interface PdoProfileMetric {
  id: string;
  label: string;
  value: number | null;
  unit: string;
}

export interface PdoProfileModel {
  id: string;
  name: string;
  country: string;
  categories: string[];
  production: PdoProfileMetric[];
  irrigation: string | null;
  varietiesOiv: string[];
  otherVarieties: string[];
  municipalities: string[];
  registration: string | null;
  amendment: string | null;
  sourceUrl: string | null;
}

export const PDO_NOT_RECORDED = "Not recorded";

function textValue(value: string | null | undefined): string | null {
  return value?.trim() || null;
}

export function splitPdoList(value: string | null | undefined): string[] {
  return [
    ...new Set(
      (value ?? "")
        .split("/")
        .map((item) => item.trim())
        .filter(Boolean),
    ),
  ];
}

export function formatPdoNumber(value: number): string {
  return new Intl.NumberFormat("en-GB", { maximumFractionDigits: 10 }).format(
    value,
  );
}

function registrationDate(value: string | null): string | null {
  if (!value) return null;
  const date = new Date(value);
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(date.getTime())
    ? new Intl.DateTimeFormat("en-GB", {
        day: "numeric",
        month: "long",
        year: "numeric",
        timeZone: "UTC",
      }).format(date)
    : textValue(value);
}

/** Shared, serializable presentation data for profiles, side-by-side views and PDFs.
 * Keep recorded characteristics separate; do not infer units or missing values.
 */
export function buildPdoProfile(
  record: PDORecord,
  countries: readonly { value: string; label: string }[] = [],
): PdoProfileModel {
  const numeric = (value: number | null) =>
    value != null && Number.isFinite(value) ? value : null;
  return {
    id: record.pdoid,
    name: record.pdoname,
    country:
      countries.find((country) => country.value === record.country)?.label ??
      record.country,
    categories: splitPdoList(record.category),
    production: [
      {
        id: "yield-hl",
        label: "Maximum yield (hl)",
        value: numeric(record["max-yield-hl"]),
        unit: "hl",
      },
      {
        id: "yield-kg",
        label: "Maximum yield (kg)",
        value: numeric(record["max-yield-kg"]),
        unit: "kg",
      },
      {
        id: "planting-density",
        label: "Minimum planting density",
        value: numeric(record["min-planting-density"]),
        unit: "vine stocks/ha",
      },
    ],
    irrigation: textValue(record.irrigation),
    varietiesOiv: splitPdoList(record.varietiesOiv),
    otherVarieties: splitPdoList(record.varieties),
    municipalities: splitPdoList(record.munic),
    registration: registrationDate(record.registration),
    amendment: textValue(record.amendment),
    sourceUrl: /^https?:\/\//i.test(record.pdoinfo) ? record.pdoinfo : null,
  };
}
