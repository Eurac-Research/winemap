"use client";

import { FileDown } from "lucide-react";

import { usePdfExport } from "../reports/usePdfExport";
import { buildPdoReport } from "./pdf/build-report";
import type { PdoProfileModel } from "./pdo-profile";
import styles from "./PdoProfile.module.css";

export function PdoPdfExport({ profile }: { profile: PdoProfileModel }) {
  const exporter = usePdfExport<{ pdoId: string; filename: string }>();
  return (
    <div>
      <button
        type="button"
        className={styles.actionButton}
        disabled={exporter.exporting}
        aria-busy={exporter.exporting}
        onClick={() =>
          void exporter.exportPdf(() => {
            // Snapshot synchronously, before loading the renderer or switching PDOs.
            const model = buildPdoReport(profile);
            return {
              downloadFilename: `winemap-${profile.id.replace(/[^a-zA-Z0-9_-]/g, "-")}.pdf`,
              context: {
                pdoId: profile.id,
                filename: `winemap-${profile.id.replace(/[^a-zA-Z0-9_-]/g, "-")}.pdf`,
              },
              generate: async () => {
                const { generatePdoPdf } = await import("./pdf/generate-pdf");
                return generatePdoPdf(model);
              },
            };
          }, "Creating PDO report")
        }
      >
        <FileDown size={16} aria-hidden="true" />
        {exporter.exporting ? "Creating PDF…" : "Export PDF"}
      </button>
      {exporter.error && (
        <p role="alert" className={styles.missing}>
          {exporter.error}
        </p>
      )}
    </div>
  );
}
