# Explorer location sampling

The Explorer popup and configurable location report share this sampler.
Open "Create location report" in the sidebar or popup, then click the map.
The panel retains indicator and climate-condition selections while changing
locations or basemaps. Topography appears first in a compact icon grid. Each ecosystem section uses one
horizontal bar chart. Climate figures show values, absolute baseline differences,
and labeled class bands. Loading and missing-data states appear in the charts,
with accessible SVG descriptions; no repeated value tables are shown. On mobile the panel
occupies the bottom of the screen, leaving the map available above it.
After sampling finishes, **Open PDF** generates a PDF locally and opens it in a
new tab. Explicit open/download links are also available if automatic opening is
blocked. Other map applications do not import this module.

The PDF contains indicator values and charts in the panel's section order, with
units, classification bands and missing-data labels. Latitude and longitude appear
below the title with five decimal places. An optional location name appears in
both the panel title and PDF title. Names apply to the selected coordinates and
are captured with the values at export time; editing the name does not resample
the data. Scenario/period labels only
identify climate bars; there are no timestamps, indicator
descriptions, source links or methodology sections. Export snapshots the completed
report, so moving to another location does not change an export in progress.
The renderer is loaded on demand, and the bundled Noto Sans fonts are licensed
under the SIL Open Font License (see `public/fonts/noto-sans/LICENSE`).
PDF URLs stay valid while their preview tabs are open; URLs used by fallback
links are retained until the originating page unloads.

## Usage

```ts
const targets = buildSamplingTargets(
  getIndicatorsWithMapByApp("environment-browser"),
  {
    indicatorIds: ["mean_temperature", "huglin", "dem"],
    // Omit climateCombinations to include all available combinations.
    climateCombinations: [
      { scenarioId: "historical", periodId: "1981-2010" },
      { scenarioId: "ssp370", periodId: "2041-2070" },
    ],
  },
);
const report = await sampleLocation(
  { longitude: 11.35, latitude: 46.5 },
  targets,
  { signal: controller.signal, onProgress: (sample, completed, total) => {} },
);
```

For React, use `useLocationReport(location, selection)`. It provides progressive
samples, completion counts, and the final report. Changing the location or
selection invalidates previous results. A completed report may contain individual
error samples; consumers should display those and allow retrying.

## Semantics

- Samples use the first raster band at each COG's maximum supported tile zoom,
  independently of map zoom. This is nearest-neighbour tile sampling, not a
  guarantee of exact native-pixel sampling or a common resolution across sources.
- Only layers explicitly present in the registry are queried. An empty indicator
  selection produces an empty report; unknown/non-Explorer IDs are rejected.
- Values are already scaled by the COG library. The adapter additionally checks
  geographic bounds and the transformed NoData sentinel. Zero remains valid.
- The upstream library masks values equal to raw NoData after scaling; a valid
  scaled value that coincides with that raw sentinel cannot be recovered through
  its public API. Known raster values should be checked before publishing reports.
- Results distinguish `ok`, `no-data`, `outside-coverage`, and `error`.
  Classifications use inclusive minima and exclusive maxima, matching the legend.
- Every result retains all classification thresholds for later bar charts with
  class bands along the y-axis.
- At most four asset reads run concurrently across reports. Identical reads are
  shared. Successful results (including missing/coverage results) are cached for
  five minutes, with at most 512 entries; failed reads are not cached here.
- Cancellation suppresses progress/results and prevents subsequent batches.
  Already queued/shared reads may finish: the upstream API exposes no abort signal.
- Final samples preserve selection/layer order; progressive samples arrive in
  completion order.

## Validation

Run `node --experimental-strip-types --test scripts/test-location-sampling.mjs`
with Node 22.18+ (tested with Node 24). Tests use controlled readers; they do not
download production rasters. Run TypeScript and ESLint checks as usual.

PDF model and rendering checks (Node 24+) run with:
`node --experimental-strip-types --test scripts/test-location-pdf.mjs`.
Set `PDF_TEST_OUTPUT` to an output PDF path to inspect the rendered fixture.
