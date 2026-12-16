import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { resolve } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { createElement } from "react";
import { renderToBuffer } from "@react-pdf/renderer";
import ts from "typescript";

// Exercise the production TSX document without adding a separate test bundler.
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith(".") && context.parentURL) {
      const url = new URL(specifier, context.parentURL);
      for (const extension of [".ts", ".tsx"]) {
        const candidate = new URL(url.href + extension);
        if (existsSync(fileURLToPath(candidate)))
          return nextResolve(candidate.href, context);
      }
    }
    return nextResolve(specifier, context);
  },
  load(url, context, nextLoad) {
    if (url.endsWith(".tsx") || url.endsWith(".ts")) {
      return {
        format: "module",
        shortCircuit: true,
        source: ts.transpileModule(readFileSync(fileURLToPath(url), "utf8"), {
          compilerOptions: {
            module: ts.ModuleKind.ESNext,
            target: ts.ScriptTarget.ESNext,
            jsx: ts.JsxEmit.ReactJSX,
          },
        }).outputText,
      };
    }
    return nextLoad(url, context);
  },
});

const { PdoReportPdf } =
  await import("../src/components/pdo-app/pdf/PdoReportPdf.tsx");
const { buildPdoReport } =
  await import("../src/components/pdo-app/pdf/build-report.ts");
const { buildPdoProfile } =
  await import("../src/components/pdo-app/pdo-profile.ts");
const { registerReportFonts } =
  await import("../src/components/reports/pdf/render-pdf.ts");
registerReportFonts(resolve("public/fonts/noto-sans"));
const records = JSON.parse(
  readFileSync("public/data/pdo/records.json", "utf8"),
);

test("PDO export snapshots full lists and preserves zero and missing values", () => {
  const profile = buildPdoProfile({
    ...records[0],
    "max-yield-hl": 0,
    "max-yield-kg": null,
  });
  const model = buildPdoReport(profile, new Date("2026-12-16T12:00:00Z"));
  assert.equal(model.exportedAt, "2026-12-16");
  assert.equal(model.profile.production[0].value, 0);
  assert.equal(model.profile.production[1].value, null);
  const varieties = [...profile.varietiesOiv];
  profile.varietiesOiv.length = 0;
  profile.production[0].value = 999;
  assert.deepEqual(model.profile.varietiesOiv, varieties);
  assert.equal(model.profile.production[0].value, 0);
  assert.ok(!("begin-lifes" in model.profile));
});

test("longest municipality list renders a multipage PDF with a source link", async () => {
  const profiles = records.map((record) => buildPdoProfile(record));
  const profile = profiles.reduce((a, b) =>
    a.municipalities.length > b.municipalities.length ? a : b,
  );
  assert.ok(profile.municipalities.length > 900);
  const model = buildPdoReport(profile);
  assert.equal(
    model.profile.municipalities.length,
    profile.municipalities.length,
  );
  const buffer = await renderToBuffer(createElement(PdoReportPdf, { model }));
  assert.equal(buffer.subarray(0, 5).toString(), "%PDF-");
  assert.ok(
    [...buffer.toString("latin1").matchAll(/\/Type \/Page\b/g)].length > 1,
  );
  assert.ok(
    buffer.toString("latin1").includes("/URI"),
    "Includes clickable source",
  );
});
