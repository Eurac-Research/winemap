import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
  climateValues,
  rankAnalogs,
} from "../src/components/climate-analogs/analogs.ts";

const data = JSON.parse(
  readFileSync(
    new URL("../public/data/pdo/pdo_analogs.json", import.meta.url),
    "utf8",
  ),
);
const records = JSON.parse(
  readFileSync(
    new URL("../public/data/pdo/records.json", import.meta.url),
    "utf8",
  ),
);
const ids = new Set(records.map((record) => record.pdoid));
const settings = { scenario: "ssp370", period: "2041-2070", count: 5 };
const reference = "PDO-AT-A0205";

test("provided rankings use reference future and candidate baseline, never the reverse", () => {
  for (const [scenario, periods] of Object.entries(data.analogs)) {
    for (const [period, references] of Object.entries(periods)) {
      for (const id of Object.keys(references)) {
        const matches = rankAnalogs(
          data,
          id,
          { scenario, period, count: 10 },
          ids,
        );
        assert.ok(matches.length <= 10);
        assert.equal(
          new Set(matches.map((match) => match.candidate_id)).size,
          matches.length,
        );
        for (const match of matches) {
          assert.notEqual(match.candidate_id, id);
          const values = climateValues(data, id, match.candidate_id, {
            scenario,
            period,
            count: 10,
          });
          assert.deepEqual(values[0], data.climate[scenario][period][id]);
          assert.deepEqual(
            values[1],
            data.climate[data.metadata.baseline.scenario][
              data.metadata.baseline.period
            ][match.candidate_id],
          );
          assert.ok(values[0] && values[1]);
        }
      }
    }
  }
});
test("match count and source ranking are preserved without mutating input", () => {
  const before = JSON.stringify(
    data.analogs[settings.scenario][settings.period][reference],
  );
  const matches = rankAnalogs(data, reference, settings, ids);
  assert.equal(matches.length, 5);
  assert.deepEqual(
    matches.map((match) => match.rank),
    [1, 2, 3, 4, 5],
  );
  assert.equal(matches[0].candidate_id, "PDO-IT-A0680");
  assert.equal(
    JSON.stringify(data.analogs[settings.scenario][settings.period][reference]),
    before,
  );
});
test("missing settings and unknown references return no fabricated matches", () => {
  assert.deepEqual(rankAnalogs(data, "missing", settings, ids), []);
  assert.deepEqual(
    rankAnalogs(data, reference, { ...settings, scenario: "missing" }, ids),
    [],
  );
  assert.deepEqual(rankAnalogs(data, reference, settings, new Set()), []);
});
test("invalid, duplicate, self and unknown candidates are excluded", () => {
  const fixture = {
    ...data,
    analogs: {
      s: {
        p: {
          r: [
            { candidate_id: "r", rank: 1, distance: 0 },
            { candidate_id: "unknown", rank: 2, distance: 0 },
            { candidate_id: "a", rank: 3, distance: NaN },
            { candidate_id: "a", rank: 4, distance: 0.2 },
            { candidate_id: "a", rank: 5, distance: 0.3 },
            { candidate_id: "b", rank: 6, distance: 0.4 },
          ],
        },
      },
    },
  };
  assert.deepEqual(
    rankAnalogs(
      fixture,
      "r",
      { scenario: "s", period: "p", count: 5 },
      new Set(["r", "a", "b"]),
    ).map((match) => match.candidate_id),
    ["a", "b"],
  );
});
