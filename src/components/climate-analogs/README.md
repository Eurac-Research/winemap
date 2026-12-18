# Climate analogs

The page at /map-applications/climate-analogs orchestrates the shared PDO map,
sidebar, profile, comparison and single-PDO PDF exports. The optional
PdoComparison.columnHeaders slot places analog navigation above the right column.
Climate rows use additionalSections and do not alter the characteristic exports.

This module owns dataset loading, settings, ranking selection and arrow animation.
The supplied public/data/pdo/pdo_analogs.json file is required for deployment.
Its schema v1 provides precomputed ranks and distances; this application does not
invent a distance formula or convert distances to similarity percentages.
The analogy is reference PDO future climate → candidate PDO baseline climate.
Baseline scenario and period come from metadata (currently Baseline, 1981–2010).
The metadata indicator hi maps to the climate value key huglin.

Changing settings clears results until Reveal is selected. The reference remains
pinned until explicitly changed. Reveal opens the highest-ranked analog directly in comparison. Selecting a numbered marker or polygon
updates the same selected ID; overlapping polygons offer a chooser. Previous and
Next stop at the ends. All matches remain on the map during comparison.

Arrows animate once per reference/settings combination during a page visit.
Panning, resizing and changing the selected match preserve their DOM identity.
Reduced-motion users see static arrows through the CSS media query; map fitting
uses the native fly animation and respects reduced-motion preferences. Reopening the page starts a new visit.

Run:
node --experimental-strip-types --test scripts/test-climate-analogs.mjs scripts/test-pdo-comparison.mjs

Manual checks: reference search/map selection, overlapping regions, reveal,
polygon/marker selection, Previous/Next/dropdown synchronization, settings
invalidation, compact baseline versus future indicators, exports, narrow layout, and
reduced motion. Verify that cycling or panning does not replay the arrows.
