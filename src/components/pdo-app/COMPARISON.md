# PDO comparison

`PdoComparison` accepts a pair of existing `PdoProfileModel` objects. It displays
recorded characteristics with aligned rows, shared list expansion and separate
single-PDO PDF exports. It does not calculate differences or similarity scores.

The Atlas owns selection, search, map interactions and the original PDO to return
to. Selection uses IDs; picker labels include country and ID for duplicate names.
While choosing, all map regions are available; overlapping regions use a chooser.
Clicking empty map space leaves the comparison intact.

The optional `onChange(side)` callback connects the view to a host.
Future analog tools can supply `additionalSections: PdoComparisonSection[]`.
Each section has a unique ID, title, optional description/icon and rows with two
values. Values can be text, React elements (for units or charts), or string lists.
Use descriptions for climate periods/scenarios and null for unavailable values.
Additional sections appear before registration by default and do not enter either PDF.
Set position: "top" to place a section directly below the PDO names and IDs. Set
layout: "compact" to render two compact tables aligned with the PDO columns;
missing values retain the standard fallback. Optional columnHeaders place
workflow controls above each PDO column.

The sidebar expands on entry and restores its previous size on exit. Both PDO
names remain in a sticky header; narrow containers stack values within each row.
Map outlines use the exported comparison colors, with a solid blue outline for B.

Run `node --experimental-strip-types --test scripts/test-pdo-comparison.mjs`.
Browser verification is intentionally left to the user.
