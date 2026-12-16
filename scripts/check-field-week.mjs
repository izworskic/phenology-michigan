import assert from "node:assert/strict";
import {
  fieldWindow,
  fieldReports,
  routeFor,
  validRegion,
  months,
  regions,
} from "../lib/field-week.mjs";
import { REGIONS as frogs } from "../lib/frogs.js";
import { REGIONS as fireflies } from "../lib/fireflies.js";
import { REGIONS as birds } from "../lib/hummingbirds.js";
import { SITES } from "../lib/lakeSmoke.mjs";
import calendar from "../data/natural-year-connections.json" with { type: "json" };
import { readFileSync } from "node:fs";

const week = fieldWindow("2026-12-28");
assert.equal(week.label, "Dec 28 – Jan 3");
assert.deepEqual(
  week.watches.map((x) => x.id),
  ["lake-smoke"],
);
assert.equal(
  fieldWindow("2028-02-23").watches.some((x) => x.id === "salamanders"),
  false,
);
assert.equal(
  fieldWindow("2028-02-24").watches.some((x) => x.id === "salamanders"),
  true,
);
assert.equal(validRegion("unknown"), "saginaw-bay");
assert.equal(validRegion(["detroit"]), "saginaw-bay");
for (const year of [2027, 2028]) {
  for (let i = 0; i < (year === 2028 ? 366 : 365); i++) {
    const day = new Date(Date.UTC(year, 0, i + 1)).toISOString().slice(0, 10);
    assert.ok(fieldWindow(day).watches.length, day);
  }
}
const page = readFileSync("components/FieldWeek.js", "utf8");
const links = { frogs, fireflies, hummingbirds: birds };
for (const entry of calendar.experiences) {
  assert.ok(
    months.some((m) =>
      fieldWindow("2026-12-01", m).watches.some((w) => w.id === entry.id),
    ),
  );
  assert.ok(page.includes(entry.id));
  for (const r of regions) {
    const target = routeFor(entry, r.id);
    const url = new URL(target.href, "https://phenology.chrisizworski.com");
    if (links[entry.id]) {
      assert.equal(url.searchParams.get("region"), r.id);
      assert.ok(links[entry.id].some((x) => x.id === r.id));
    }
    if (url.searchParams.has("location"))
      assert.ok(SITES.some((x) => x.id === url.searchParams.get("location")));
  }
}
const today = "2026-12-16";
const area = {
  id: "detroit",
  phases: [
    {
      name: "Fruits and seeds",
      species: [
        {
          name: "winterberry holly",
          date: "2026-12-11",
          source: "inaturalist",
        },
        { name: "too old", date: "2026-12-01", source: "inaturalist" },
        { name: "future", date: "2026-12-17", source: "usa-npn" },
      ],
    },
  ],
};
const geo = {
  status: "current",
  asOfDate: today,
  sourceStatus: { iNaturalist: "ok", usaNpn: "ok" },
  regions: [area, { id: "saginaw-bay", phases: [] }],
  windowStart: "2026-12-02",
  windowEnd: today,
};
const county = [{ name: "Bay County example", date: "2026-12-15" }];
const read = (data = geo, r = "detroit") =>
  fieldReports(data, county, r, today);
assert.deepEqual(
  read().rows.map((r) => r.name),
  ["winterberry holly"],
);
assert.deepEqual(
  read(geo, "saginaw-bay").rows.map((r) => r.name),
  ["Bay County example"],
);
assert.equal(read({ ...geo, status: "stale" }).rows.length, 0);
assert.equal(read({ ...geo, asOfDate: "2026-12-13" }).rows.length, 0);
assert.equal(read({ ...geo, asOfDate: "2026-12-17" }).rows.length, 0);
assert.equal(
  read({ ...geo, sourceStatus: { iNaturalist: "unavailable", usaNpn: "ok" } })
    .rows.length,
  0,
);
assert.match(
  read({ ...geo, sourceStatus: { iNaturalist: "partial", usaNpn: "ok" } }).note,
  /gaps/,
);
assert.match(read(null).note, /unavailable/);
assert.equal(read(null, "saginaw-bay").rows.length, 1);
assert.equal(read().rows.length, 1);
console.log(
  "All annual windows, supported tracker links, regional isolation, gaps and recovery passed",
);
