import type { ReactElement } from "react";
import { Font, pdf, type DocumentProps } from "@react-pdf/renderer";

let fontsRegistered = false;

export function registerReportFonts(basePath = "/fonts/noto-sans") {
  if (fontsRegistered) return;
  Font.register({
    family: "ReportSans",
    fonts: [
      { src: basePath + "/NotoSans-Regular.ttf", fontWeight: 400 },
      { src: basePath + "/NotoSans-Bold.ttf", fontWeight: 700 },
    ],
  });
  fontsRegistered = true;
}

/** Import this module lazily to keep the PDF renderer out of the initial bundle. */
export async function renderReportPdf(
  document: ReactElement<DocumentProps>,
): Promise<Blob> {
  registerReportFonts();
  return pdf(document).toBlob();
}
