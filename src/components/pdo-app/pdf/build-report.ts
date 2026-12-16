import type { PdoProfileModel } from "../pdo-profile";

export interface PdoReportModel {
  profile: PdoProfileModel;
  exportedAt: string;
}

export function buildPdoReport(
  profile: PdoProfileModel,
  now = new Date(),
): PdoReportModel {
  return {
    profile: structuredClone(profile),
    exportedAt: now.toISOString().slice(0, 10),
  };
}
