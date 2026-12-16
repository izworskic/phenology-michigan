import assert from "node:assert/strict";
import { riverURL, riverEvidence } from "../lib/river-evidence.mjs";
import { RIVERS } from "../lib/phenology.js";
const now = new Date("2026-12-16T12:45:00Z");
const url = new URL(riverURL(RIVERS, now));
assert.equal(url.origin, "https://api.waterdata.usgs.gov");
assert.equal(
  url.searchParams.get("monitoring_location_id"),
  "USGS-04136000,USGS-04157005,USGS-04142000",
);
assert.equal(url.searchParams.get("datetime"), "2026-12-14T12:00:00Z/..");
const row = {
  monitoring_location_id: "USGS-04136000",
  parameter_code: "00060",
  unit_of_measure: "ft^3/s",
  statistic_id: "00011",
  time_series_id: "flow",
  value: "876",
  time: "2026-12-16T12:30:00+00:00",
  approval_status: "Provisional",
  qualifier: null,
};
const old = { ...row, value: "921", time: "2026-12-14T12:30:00+00:00" };
const temp = {
  ...row,
  time_series_id: "temperature",
  parameter_code: "00010",
  unit_of_measure: "degC",
  value: "2.4",
};
const sag = { ...row, monitoring_location_id: "USGS-04157005", value: "-3710" };
const pack = (rows) => ({
  type: "FeatureCollection",
  features: rows.map((properties) => ({ properties })),
  numberReturned: rows.length,
  links: [],
});
const read = (...rows) => riverEvidence(pack(rows), RIVERS, now);
const [a, s, r] = read(row, sag, temp, old);
assert.deepEqual(
  [a.flow, a.temp, a.trend, s.flow, s.trend, r.temp, r.flow],
  [876, 2.4, "steady", -3710, null, null, null],
);
assert.equal(a.flowProvisional, true);
assert.equal(read({ ...row, value: "0" })[0].flow, 0);
assert.equal(read({ ...temp, value: "0" })[0].temp, 0);
assert.equal(read({ ...old, value: "600" }, row)[0].trend, "rising");
assert.equal(read({ ...old, value: "1200" }, row)[0].trend, "dropping");
assert.equal(read({ ...old, time_series_id: "other" }, row)[0].trend, null);
assert.equal(read(row, { ...row, value: "877" })[0].flow, null);
assert.equal(
  read(row, { ...row, time: "2026-12-15T12:30:00Z" })[0].trend,
  null,
);
for (const patch of [
  { time: "2026-12-16T09:44:00Z" },
  { time: "2026-12-16T12:46:00Z" },
  { time: "bad" },
  { monitoring_location_id: "USGS-00000000" },
  { value: "-999999" },
  { value: null },
  { value: "" },
  { value: "ice" },
  { value: "2.4X" },
  { unit_of_measure: "m^3/s" },
  { qualifier: ["Ice"] },
  { statistic_id: "00003" },
  { approval_status: "unknown" },
]) {
  const result = read({ ...row, ...patch }, temp)[0];
  assert.equal(result.flow, null, JSON.stringify(patch));
  assert.equal(result.temp, 2.4);
}
for (const bad of [
  null,
  {},
  { ...pack([row]), links: [{ rel: "next" }] },
  { ...pack([row]), numberReturned: 2 },
]) {
  const out = riverEvidence(bad, RIVERS, now);
  assert.equal(out.length, 3);
  assert.ok(out.every((x) => x.flow === null && x.temp === null));
}
console.log(
  "USGS three-site batch, units, signed flow, missing and stale readings, revisions, partial pages and trend guards passed.",
);
