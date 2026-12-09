"use client";

import { useEffect, useRef, useState } from "react";
import type { Indicator } from "@/content/indicators";

import { buildPdfModel } from "./build-report";
import type { LocationReportSamples } from "./types";

type ExportResult = {
  url: string;
  report: LocationReportSamples;
  locationName: string;
};

export function useReportPdfExport() {
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ExportResult | null>(null);
  const busy = useRef(false);
  const mounted = useRef(false);
  const urls = useRef<
    { url: string; preview: Window | null; retained?: boolean }[]
  >([]);

  useEffect(() => {
    mounted.current = true;
    const retainedUrls = urls.current;
    return () => {
      mounted.current = false;
      // Do not revoke a URL while its PDF tab is still using it. The browser
      // releases remaining URLs when the originating document is unloaded.
      for (const item of retainedUrls) {
        if (!item.retained && (!item.preview || item.preview.closed))
          URL.revokeObjectURL(item.url);
      }
    };
  }, []);

  async function exportPdf(
    report: LocationReportSamples,
    indicators: readonly Indicator[],
    locationName = "",
  ) {
    if (busy.current || !report.samples.length) return;
    busy.current = true;
    setExporting(true);
    setError(null);
    setResult(null);
    let preview: Window | null = null;
    try {
      // Snapshot and reserve the tab during the click, before the lazy import.
      const model = buildPdfModel(report, indicators, locationName);
      preview = window.open("about:blank", "_blank");
      if (preview) {
        preview.opener = null;
        preview.document.title = "Creating location report";
        preview.document.body.textContent = "Creating PDF…";
      }
      const { generateReportPdf } = await import("./pdf/generate-pdf");
      const blob = await generateReportPdf(model);
      const url = URL.createObjectURL(blob);
      // Release previous exports once their preview tabs have closed.
      const retained = urls.current.filter((item) => {
        if (item.retained || (item.preview && !item.preview.closed))
          return true;
        URL.revokeObjectURL(item.url);
        return false;
      });
      urls.current.splice(0, urls.current.length, ...retained, {
        url,
        preview,
      });
      if (preview && !preview.closed) preview.location.replace(url);
      if (mounted.current)
        setResult({ url, report, locationName: model.locationName });
      else if (!preview || preview.closed) URL.revokeObjectURL(url);
    } catch (cause) {
      preview?.close();
      console.error("Location report PDF export failed", cause);
      if (mounted.current)
        setError("The PDF could not be created. Please try again.");
    } finally {
      busy.current = false;
      if (mounted.current) setExporting(false);
    }
  }

  function retainUrl(url: string) {
    // Links may open an additional tab which we cannot track. Let the browser
    // release that URL on document unload rather than invalidate its viewer.
    const item = urls.current.find((entry) => entry.url === url);
    if (item) item.retained = true;
  }

  return { exporting, error, result, exportPdf, retainUrl };
}
