import { Font, pdf } from "@react-pdf/renderer";

import type { PdfReportModel } from "../build-report";
import { LocationReportPdf } from "./LocationReportPdf";

let fontsRegistered = false;

export async function generateReportPdf(model: PdfReportModel): Promise<Blob> {
  if (!fontsRegistered) {
    Font.register({
      family: "ReportSans",
      fonts: [
        { src: "/fonts/noto-sans/NotoSans-Regular.ttf", fontWeight: 400 },
        { src: "/fonts/noto-sans/NotoSans-Bold.ttf", fontWeight: 700 },
      ],
    });
    fontsRegistered = true;
  }
  return pdf(<LocationReportPdf model={model} />).toBlob();
}
