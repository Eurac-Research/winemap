"use client";

import type { Indicator } from "@/content/indicators";

import { usePdfExport } from "@/components/reports/usePdfExport";
import { buildPdfModel } from "./build-report";
import type { LocationReportSamples } from "./types";

/** Explorer adapter; browser export handling is shared with PDO reports. */
export function useReportPdfExport() {
  const exporter = usePdfExport<{
    report: LocationReportSamples;
    locationName: string;
  }>();
  function exportPdf(
    report: LocationReportSamples,
    indicators: readonly Indicator[],
    locationName = "",
  ) {
    if (!report.samples.length) return;
    return exporter.exportPdf(() => {
      const model = buildPdfModel(report, indicators, locationName);
      return {
        context: { report, locationName: model.locationName },
        generate: async () => {
          const { generateReportPdf } = await import("./pdf/generate-pdf");
          return generateReportPdf(model);
        },
      };
    }, "Creating location report");
  }
  return { ...exporter, exportPdf };
}
