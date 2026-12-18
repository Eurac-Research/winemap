"use client";

import { useEffect, useState } from "react";

import type { AnalogData } from "./analogs";

export function useAnalogData() {
  const [data, setData] = useState<AnalogData | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    fetch("/data/pdo/pdo_analogs.json", { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error("Unable to load climate analogs.");
        const payload = (await response.json()) as AnalogData;
        if (
          payload.schema_version !== 1 ||
          !payload.analogs ||
          !payload.climate ||
          !payload.metadata?.baseline ||
          !payload.metadata?.indicators
        )
          throw new Error("Unsupported climate analog dataset.");
        if (!controller.signal.aborted) setData(payload);
      })
      .catch((error) => {
        if (!controller.signal.aborted) setError(error.message);
      });
    return () => controller.abort();
  }, []);
  return { data, error };
}
