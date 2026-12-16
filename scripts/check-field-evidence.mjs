import assert from "node:assert/strict";
import {
  readBayBuoy,
  bayEvidence,
  sevenDayFrostClear,
} from "../lib/bay-evidence.mjs";
import { buildFirstFreezeEvidence } from "../lib/first-freeze.mjs";
import {
  seasonalSnapshot,
  wmsUrl,
  requestDates,
} from "../lib/seasonal-heat.mjs";
import handler from "../pages/api/seasonal-heat.js";

// Regression: this exact November row was still the first line on Dec 16.
const sample = `#YY MM DD hh mm WDIR WSPD GST WVHT DPD APD MWD PRES ATMP WTMP DEWP VIS PTDY TIDE
#yr mo dy hr mn degT m/s m/s m sec sec degT hPa degC degC degC nmi hPa ft
2026 11 03 15 00 MM MM MM 0.1 MM MM 231 MM MM 15.7 MM MM MM MM`;
const winter = new Date("2026-12-16T12:00Z");
const recent = new Date("2026-11-03T18:00Z");
assert.equal(readBayBuoy(sample, winter), null);
assert.equal(readBayBuoy(sample, new Date(+recent + 1)), null);
assert.equal(readBayBuoy(sample, new Date("2026-11-03T14:59Z")), null);
const row = readBayBuoy(sample, recent);
assert.equal(row.waterTempF, 60);
assert.equal(row.waveFt, 0.3);
assert.equal(row.windMph, null);
assert.equal(readBayBuoy(sample.replace("15.7", "0.0"), recent).waterTempF, 32);
for (const bad of ["WTMP", "degC", "11 03", "15 00"])
  assert.equal(readBayBuoy(sample.replace(bad, "??"), recent), null);
for (const bad of ["15X", "MM", "999", "NaN"])
  assert.equal(
    readBayBuoy(sample.replace("15.7", bad), recent).waterTempF,
    null,
  );
const daily = {
  iceConc: 0,
  iceDate: "2026-12-15",
  glseaF: 60,
  glseaDate: "2026-11-01",
};
const grid = bayEvidence(
  {},
  daily,
  buildFirstFreezeEvidence({
    now: winter,
    bay: daily,
    signalGeneratedAt: winter.toISOString(),
  }),
);
assert.equal(grid.iceConc, 0);
assert.equal(grid.glseaF, null);
assert.equal(grid.glseaDate, null);
assert.equal(sevenDayFrostClear({ lows: Array(7).fill(49), frost: [] }), true);
for (const lows of [
  null,
  [],
  Array(6).fill(70),
  [45, 45, null, 48, 44, 50, 45],
  [45, 45, 36, 48, 44, 50, 45],
]) {
  assert.equal(sevenDayFrostClear({ lows, frost: [] }), false);
}

const payload = (key, n) => ({
  type: "FeatureCollection",
  features: [{ properties: { [key]: n } }],
});
const current = payload("AGDD", 99);
for (const asOfDate of ["2026-02-30", "2026-12-16", "2026-12-17", "2025-12-15"])
  assert.throws(() =>
    seasonalSnapshot({ lat: 43.6, lon: -83.9, now: winter, asOfDate, current }),
  );
assert.throws(() => wmsUrl(43.6, -83.9, "2026-04-31", "current"));
assert.equal(
  seasonalSnapshot({
    lat: 43.6,
    lon: -83.9,
    now: winter,
    asOfDate: "2026-12-15",
    current,
    previous: current,
    previousDate: "2026-12-09",
  }).weekChangeGdd50F,
  null,
);

// Pin now so the API tests remain meaningful during the Jan 1 pending period.
const Clock = global.Date,
  fetcher = global.fetch;
try {
  global.Date = class extends Clock {
    constructor(...args) {
      super(...(args.length ? args : [+winter]));
    }
    static now() {
      return +winter;
    }
  };
  const dates = requestDates();
  for (const broken of ["none", "anomaly", "previous", "current", "both"]) {
    global.fetch = async (href) => {
      const u = new URL(href);
      const part = u.searchParams.get("layers").includes("anomaly")
        ? "anomaly"
        : u.searchParams.get("time") === dates.previousDate
          ? "previous"
          : "current";
      if (part === broken || (broken === "both" && part !== "current"))
        throw Error("fixture source outage");
      return {
        ok: true,
        json: async () =>
          part === "anomaly"
            ? payload("AGDD_ANOMALY", 0)
            : payload("AGDD", part === "previous" ? 90 : 99),
      };
    };
    const res = {
      setHeader() {},
      status(n) {
        this.code = n;
        return this;
      },
      json(body) {
        this.body = body;
      },
    };
    await handler({ method: "GET", query: { lat: "43.6", lon: "-83.9" } }, res);
    assert.equal(res.code, broken === "current" ? 503 : 200);
    assert.equal(res.body.totalGdd50F, broken === "current" ? null : 99);
    assert.equal(
      res.body.status,
      broken === "current"
        ? "UNAVAILABLE"
        : ["anomaly", "both"].includes(broken)
          ? "PARTIAL"
          : "AVAILABLE",
    );
    if (broken !== "current")
      assert.equal(
        res.body.weekChangeGdd50F,
        ["previous", "both"].includes(broken) ? null : 9,
      );
  }
} finally {
  global.Date = Clock;
  global.fetch = fetcher;
}
console.log(
  "Bay buoy time and units, grid freshness, incomplete frost and partial heat API passed.",
);
