import { renderReportPdf } from "../../reports/pdf/render-pdf";
import type { PdoReportModel } from "./build-report";
import { PdoReportPdf } from "./PdoReportPdf";

export function generatePdoPdf(model: PdoReportModel): Promise<Blob> {
  return renderReportPdf(<PdoReportPdf model={model} />);
}
