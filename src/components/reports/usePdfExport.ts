"use client";

import { useEffect, useRef, useState } from "react";

export function usePdfExport<T>() {
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<({ url: string } & T) | null>(null);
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
    prepare: () => {
      context: T;
      generate: () => Promise<Blob>;
      downloadFilename?: string;
    },
    title = "Creating report",
  ) {
    if (busy.current) return;
    busy.current = true;
    setExporting(true);
    setError(null);
    setResult(null);
    let preview: Window | null = null;
    try {
      // Snapshot and reserve the tab during the click, before the lazy import.
      const { context, generate, downloadFilename } = prepare();
      preview = window.open("about:blank", "_blank");
      if (preview) {
        preview.opener = null;
        preview.document.title = title;
        preview.document.body.textContent = "Creating PDF…";
      }
      const blob = await generate();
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
        retained: !!downloadFilename && (!preview || preview.closed),
      });
      if (preview && !preview.closed) preview.location.replace(url);
      else if (downloadFilename) {
        const link = document.createElement("a");
        link.href = url;
        link.download = downloadFilename;
        document.body.appendChild(link);
        link.click();
        link.remove();
      }
      if (mounted.current) setResult({ ...context, url });
      else if (!downloadFilename && (!preview || preview.closed))
        URL.revokeObjectURL(url);
    } catch (cause) {
      preview?.close();
      console.error("Report PDF export failed", cause);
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
