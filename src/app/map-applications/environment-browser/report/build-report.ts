import type { Indicator } from "@/content/indicators";

import type { LocationReportSamples, LocationSample } from "./types";

export function chartDomain(
  indicator: {
    map?: Partial<
      Pick<
        NonNullable<Indicator["map"]>,
        "unit" | "displayRange" | "classifications"
      >
    >;
  },
  samples: readonly LocationSample[],
) {
  const values = samples.flatMap((sample) =>
    sample.status === "ok" ? [sample.value] : [],
  );
  const boundaries = (indicator.map?.classifications ?? []).flatMap((item) =>
    [item.min, item.max].filter((value): value is number => value != null),
  );
  const range = indicator.map?.displayRange ?? [0, 1];
  const min = Math.min(0, range[0], ...values, ...boundaries);
  const max = Math.max(0, range[1], ...values, ...boundaries);
  return [min, max > min ? max : min + 1] as const;
}

export function baselineDifference(
  sample: LocationSample,
  samples: readonly LocationSample[],
) {
  const baseline = samples.find(
    (item) =>
      item.indicatorId === sample.indicatorId &&
      item.scenarioId === "historical" &&
      item.status === "ok",
  );
  return sample.status === "ok" &&
    sample.scenarioId &&
    sample.scenarioId !== "historical" &&
    baseline?.status === "ok"
    ? sample.value - baseline.value
    : null;
}

export const formatReportValue = (value: number, maximumFractionDigits = 1) =>
  new Intl.NumberFormat("en", { maximumFractionDigits }).format(value);

export function sampleStatus(
  sample: LocationSample,
  maximumFractionDigits = 1,
) {
  if (sample.status === "ok")
    return formatReportValue(sample.value, maximumFractionDigits);
  if (sample.status === "outside-coverage") return "Outside coverage";
  if (sample.status === "error") return "Unable to load";
  return "No data";
}

/** Shared display order for the panel and exported document. */
export const REPORT_CATEGORY_ORDER = [
  "topography",
  "climate",
  "ecosystem-conditions",
  "ecosystem-services",
] as const;

export type PdfIndicator = {
  id: string;
  name: string;
  map: Partial<
    Pick<
      NonNullable<Indicator["map"]>,
      "unit" | "displayRange" | "classifications"
    >
  >;
  samples: LocationSample[];
};

export const locationReportTitle = (name = "") =>
  name.trim() ? `Location report · ${name.trim()}` : "Location report";

export type PdfReportModel = {
  locationName: string;
  location: LocationReportSamples["location"];
  sections: {
    category: (typeof REPORT_CATEGORY_ORDER)[number];
    indicators: PdfIndicator[];
  }[];
};

/** Freeze the completed values and their display settings before asynchronous rendering. */
export function buildPdfModel(
  report: LocationReportSamples,
  indicators: readonly Indicator[],
  locationName = "",
): PdfReportModel {
  return structuredClone({
    locationName: locationName.trim(),
    location: report.location,
    sections: REPORT_CATEGORY_ORDER.flatMap((category) => {
      const included = indicators
        .filter((indicator) => indicator.category === category)
        .flatMap((indicator) => {
          const samples = report.samples.filter(
            (sample) => sample.indicatorId === indicator.id,
          );
          if (!samples.length) return [];
          return [
            {
              id: indicator.id,
              name: indicator.id === "dem" ? "Elevation" : indicator.name,
              map: {
                unit: indicator.map?.unit,
                displayRange: indicator.map?.displayRange,
                classifications: indicator.map?.classifications,
              },
              samples,
            },
          ];
        });
      return included.length ? [{ category, indicators: included }] : [];
    }),
  });
}
