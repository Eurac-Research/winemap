import assert from "node:assert/strict";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { resolve } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { createElement } from "react";
import { Font, renderToBuffer } from "@react-pdf/renderer";
import ts from "typescript";

import {
  buildPdfModel,
  locationReportTitle,
} from "../src/app/map-applications/environment-browser/report/build-report.ts";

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

const { LocationReportPdf } =
  await import("../src/app/map-applications/environment-browser/report/pdf/LocationReportPdf.tsx");
Font.register({
  family: "ReportSans",
  fonts: [
    {
      src: resolve("public/fonts/noto-sans/NotoSans-Regular.ttf"),
      fontWeight: 400,
    },
    {
      src: resolve("public/fonts/noto-sans/NotoSans-Bold.ttf"),
      fontWeight: 700,
    },
  ],
});

function fixture() {
  const indicators = [
    {
      id: "climate",
      category: "climate",
      name: "Temperature",
      map: {
        unit: "°C",
        displayRange: [-10, 30],
        classifications: [
          { label: "Cool", max: 10 },
          { label: "Warm", min: 10 },
        ],
      },
    },
    { id: "dem", category: "topography", name: "DEM", map: { unit: "m" } },
    {
      id: "service",
      category: "ecosystem-services",
      name: "Pollination",
      map: {},
    },
    {
      id: "condition",
      category: "ecosystem-conditions",
      name: "Naturalness",
      map: {},
    },
    { id: "excluded", category: "climate", name: "Not selected", map: {} },
  ];
  const sample = (indicatorId, value, extra = {}) => ({
    indicatorId,
    url: indicatorId,
    status: "ok",
    value,
    label: indicatorId,
    classifications: [],
    ...extra,
  });
  const report = {
    location: { latitude: 46, longitude: 11 },
    generatedAt: "2000-01-01",
    samples: [
      sample("climate", 0, { scenarioId: "historical", periodId: "1981-2010" }),
      sample("climate", -5, {
        url: "future",
        scenarioId: "ssp370",
        periodId: "2041-2070",
      }),
      sample("climate", null, {
        url: "missing",
        status: "no-data",
        scenarioId: "ssp585",
        periodId: "2041-2070",
      }),
      sample("dem", 500),
      sample("condition", null, { status: "outside-coverage" }),
      sample("service", null, {
        status: "error",
        message: "Internal error detail",
      }),
    ],
  };
  return { indicators, report };
}

test("PDF content follows panel order, excludes unselected indicators and snapshots nested data", () => {
  const { indicators, report } = fixture();
  const model = buildPdfModel(report, indicators);
  assert.deepEqual(
    model.sections.map((section) => section.category),
    ["topography", "climate", "ecosystem-conditions", "ecosystem-services"],
  );
  assert.equal(model.sections[0].indicators[0].name, "Elevation");
  assert.equal(model.sections[1].indicators.length, 1);
  assert.equal(model.sections[1].indicators[0].samples[0].value, 0);
  assert.equal(model.generatedAt, undefined);
  assert.deepEqual(model.location, { latitude: 46, longitude: 11 });
  report.location.latitude = -12.34567;
  assert.deepEqual(model.location, { latitude: 46, longitude: 11 });
  report.samples[0].value = 999;
  indicators[0].map.classifications[0].label = "Changed";
  assert.equal(model.sections[1].indicators[0].samples[0].value, 0);
  assert.equal(
    model.sections[1].indicators[0].map.classifications[0].label,
    "Cool",
  );
  assert.deepEqual(buildPdfModel({ ...report, samples: [] }, indicators), {
    location: report.location,
    locationName: "",
    sections: [],
  });
});

test("optional location names are trimmed and used only when provided", () => {
  const { indicators, report } = fixture();
  assert.equal(
    buildPdfModel(report, indicators, "  South vineyard  ").locationName,
    "South vineyard",
  );
  assert.equal(
    locationReportTitle(" South vineyard "),
    "Location report · South vineyard",
  );
  assert.equal(locationReportTitle("   "), "Location report");
  assert.equal(buildPdfModel(report, indicators).locationName, "");
});

test("production PDF renders all sections, unicode, negative values and missing states across pages", async () => {
  const { indicators, report } = fixture();
  const model = buildPdfModel(report, indicators);
  model.locationName = "South vineyard";
  // A full-length report exercises page wrapping.
  const climate = model.sections[1].indicators[0];
  model.sections[1].indicators = Array.from({ length: 5 }, (_, i) => ({
    ...climate,
    id: `climate-${i}`,
    name: `Temperature ${i + 1}`,
  }));
  for (const [sectionIndex, count] of [
    [0, 4],
    [2, 3],
    [3, 12],
  ]) {
    const first = model.sections[sectionIndex].indicators[0];
    model.sections[sectionIndex].indicators = Array.from(
      { length: count },
      (_, i) => ({
        ...first,
        id: `${first.id}-${i}`,
        name:
          i === 9
            ? "Persistence of Vineyard Landscapes"
            : `${first.name} ${i + 1}`,
      }),
    );
  }
  const buffer = await renderToBuffer(
    createElement(LocationReportPdf, { model }),
  );
  assert.equal(buffer.subarray(0, 5).toString(), "%PDF-");
  const pages = [...buffer.toString("latin1").matchAll(/\/Type \/Page\b/g)];
  assert.ok(pages.length >= 3, "Full report must paginate");
  assert.ok(buffer.length > 10000, "PDF embeds fonts and chart content");
  if (process.env.PDF_TEST_OUTPUT)
    writeFileSync(process.env.PDF_TEST_OUTPUT, buffer);
});
