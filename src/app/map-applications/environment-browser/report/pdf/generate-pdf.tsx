import { renderReportPdf } from "../../../../../components/reports/pdf/render-pdf";
import type { PdfReportModel } from "../build-report";
import { LocationReportPdf } from "./LocationReportPdf";

export async function generateReportPdf(model: PdfReportModel): Promise<Blob> {
  return renderReportPdf(<LocationReportPdf model={model} />);
}
