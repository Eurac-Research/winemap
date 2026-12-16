# Shared PDF toolkit

The Explorer location report and PDO profile export share:

- `usePdfExport`: synchronous snapshot preparation, preview tab reservation,
  lazy generation, busy/error states, and object URL retention for open tabs
  and fallback download links.
- `pdf/render-pdf`: bundled Noto Sans font registration and Blob generation.
  Import this only from a lazily loaded report generator.
- `pdf/ReportPage`: A4 margins, typography, and page numbering.

Each report supplies its own serializable snapshot and document template.
The Explorer adapter preserves its existing result shape and report identity.

PDO export uses the shared profile model, keeps hl and kg yields separate,
omits begin-lifes, and includes complete variety and municipality lists.
Lists flow across pages. The export date is labeled as an export date,
not a data update date. Source links are clickable.
Selecting another PDO does not change an export already in progress.

Validation (Node 24):
`node --experimental-strip-types --test scripts/test-location-pdf.mjs scripts/test-pdo-pdf.mjs`

Browser interaction and visual checks are left to the user.
