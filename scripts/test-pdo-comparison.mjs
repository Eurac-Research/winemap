import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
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
    if (url.endsWith(".css"))
      return {
        format: "module",
        shortCircuit: true,
        source: "export default new Proxy({}, { get: (_, key) => key });",
      };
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

const { PdoComparison } =
  await import("../src/components/pdo-app/PdoComparison.tsx");
const { buildPdoProfile } =
  await import("../src/components/pdo-app/pdo-profile.ts");
const records = JSON.parse(
  readFileSync("public/data/pdo/records.json", "utf8"),
);

test("comparison preserves independent characteristics, missing values and single-PDO exports", () => {
  const profiles = [
    buildPdoProfile({
      ...records[0],
      "max-yield-hl": 0,
      "max-yield-kg": null,
      irrigation: "Allowed/Prohibited",
    }),
    buildPdoProfile(records[1]),
  ];
  const before = structuredClone(profiles);
  const html = renderToStaticMarkup(createElement(PdoComparison, { profiles }));
  assert.ok(html.includes(profiles[0].name) && html.includes(profiles[1].name));
  assert.ok(
    html.includes("Maximum yield (hl)") && html.includes("Maximum yield (kg)"),
  );
  assert.ok(
    html.includes("Allowed/Prohibited") && html.includes("Not recorded"),
  );
  assert.equal((html.match(/aria-label="Export PDF"/g) ?? []).length, 2);
  assert.ok(html.includes("Show all for both PDOs"));
  assert.ok(!html.includes("begin-lifes"));
  assert.deepEqual(profiles, before);
});

test("caller-supplied climate sections render values without calculating differences", () => {
  const html = renderToStaticMarkup(
    createElement(PdoComparison, {
      profiles: [buildPdoProfile(records[0]), buildPdoProfile(records[1])],
      additionalSections: [
        {
          id: "climate",
          title: "Climate indicators",
          description: "Historical · 1981–2010",
          rows: [
            {
              id: "temperature",
              label: "Mean temperature",
              values: ["12.3 °C", "14.8 °C"],
            },
          ],
        },
      ],
    }),
  );
  assert.ok(html.includes("Climate indicators"));
  assert.ok(html.includes("12.3 °C") && html.includes("14.8 °C"));
  assert.ok(html.includes("Historical · 1981–2010"));
  assert.ok(!html.includes("2.5 °C"));
});

test("compact top sections precede characteristics and preserve column values", () => {
  const html = renderToStaticMarkup(
    createElement(PdoComparison, {
      profiles: [buildPdoProfile(records[0]), buildPdoProfile(records[1])],
      additionalSections: [
        {
          id: "climate",
          title: "Climate indicators",
          position: "top",
          layout: "compact",
          rows: [
            {
              id: "period",
              label: "Period",
              values: ["2071–2100", "1981–2010"],
            },
            { id: "index", label: "Dryness Index", values: [0, null] },
          ],
        },
      ],
    }),
  );
  assert.ok(html.indexOf("</h3>") < html.indexOf("Climate indicators"));
  for (const record of records.slice(0, 2)) {
    const idPosition = html.indexOf(`>${record.pdoid}</p>`);
    assert.ok(idPosition > html.indexOf("</h3>"));
    assert.ok(idPosition < html.indexOf("Climate indicators"));
  }
  assert.ok(html.indexOf("Climate indicators") < html.indexOf("Wine regions"));
  const tables = html.match(/<table[\s\S]*?<\/table>/g) ?? [];
  assert.equal(tables.length, 2);
  assert.ok(
    tables[0].includes("2071–2100") && !tables[0].includes("1981–2010"),
  );
  assert.ok(
    tables[1].includes("1981–2010") && !tables[1].includes("2071–2100"),
  );
  assert.ok(tables[0].includes(">0</td>"));
  assert.ok(tables[1].includes("Not recorded"));
  assert.equal(
    (html.match(/<h4[^>]*>Climate indicators<\/h4>/g) ?? []).length,
    1,
  );
  assert.equal((html.match(/aria-label="Export PDF"/g) ?? []).length, 2);
});
