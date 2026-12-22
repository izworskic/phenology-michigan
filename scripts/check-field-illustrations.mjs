import { verify } from "./credit-webp.mjs";
import { field, works, seasons, sheetTitle, imageMap, structured } from "../lib/illustrations.mjs";
import { credit, person, site } from "../lib/art-credits.mjs";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { noteFor } from "./field-drawing-notes.mjs";
import { draw, model, requestImage } from "./draw-almanac.mjs";
import { readFileSync } from "node:fs";
import library from "../data/field-illustrations/library.json" with { type: "json" };
import {
  weeklyIllustration,
  subjectKey,
  illustrationRecords,
} from "../lib/field-illustrations.mjs";
import {
  addEntry,
  checkLibrary,
  collect,
  plan,
  weekOf,
} from "./weekly-illustrations.mjs";
import { places } from "../lib/almanac.mjs";
import { fieldReports } from "../lib/field-week.mjs";

const today = "2026-12-16";
const first = {
  ...noteFor(
    { id: "wild-turkey", subject: "Wild Turkey", phase: "county-birds" },
    today,
  ),
  subject: "Wild Turkey",
  region: "gaylord",
  phase: "county-birds",
  origin: { source: "eBird", observed: "2026-12-15", added: today, model },
};
const bird = (subject = "Wild Turkey", date = "2026-12-15") => ({
  name: subject,
  date,
  location: "private",
});
const sample = (id = "gaylord", birds = [bird()], asOf = today) => ({
  id,
  asOf,
  state: "ready",
  birds,
});
const choose = (s, day = today) =>
  weeklyIllustration("gaylord", day, { sample: s }, [first]);
const dry = (birds, entries = [], region = "gaylord") =>
  plan({
    today,
    entries,
    regions: { [region]: { sample: sample(region, birds) } },
  });
assert.ok(checkLibrary() > 0);
assert.equal(choose(sample()).src, "/almanac/field/wild-turkey.webp");
assert.equal(choose(sample()).record.day, "2026-12-15");
assert.equal(
  choose(sample("gaylord", [bird("Wild Turkey", "2026-12-10")])).title,
  first.title,
);
assert.equal(
  choose(
    sample("gaylord", [bird("Wild Turkey", "2027-01-01")], "2027-01-02"),
    "2027-01-02",
  ).record.day,
  "2027-01-01",
);
assert.equal(
  choose(
    sample("gaylord", [bird("Wild Turkey", "2027-07-06")], "2027-07-06"),
    "2027-07-06",
  ),
  null,
);
for (const x of [
  null,
  sample("detroit"),
  sample("gaylord", []),
  { ...sample(), state: "unavailable" },
  { ...sample(), notable: true },
  { ...sample(), asOf: "2026-12-15" },
  ...[
    bird("Wild Turkey", "2026-12-09"),
    bird("Wild Turkey", "2026-12-17"),
    bird("Wild Turkey", "2026-02-31"),
    bird("Turkey Vulture"),
    { ...bird(), reviewed: false },
  ].map((item) => sample("gaylord", [item])),
]) {
  assert.equal(choose(x), null);
}
assert.equal(
  choose({
    ...sample("gaylord", [{ ...bird(), reviewed: true }]),
    notable: true,
  }).caption,
  "Wild Turkey",
);
assert.equal(subjectKey("Wilson’s Warbler"), subjectKey("Wilson's Warbler"));
assert.equal(
  dry([bird("Common Goldeneye"), bird("Mallard")]).reason,
  "no-new-subject",
);
assert.equal(
  dry([bird("Wild Turkey"), bird("Bald Eagle")], [first]).reason,
  "already-added",
);
assert.equal(dry([bird("Wild Turkey")], [first], "detroit").selected, null);
assert.equal(
  dry(
    [bird("Wild Turkey")],
    [{ ...first, origin: { ...first.origin, added: "2026-12-10" } }],
    "detroit",
  ).reason,
  "no-new-subject",
);
assert.equal(weekOf("2026-12-20") + 1, weekOf("2026-12-21"));
assert.equal(weekOf("2026-12-31"), weekOf("2027-01-01"));
const test = dry([
  bird("WILD TURKEY"),
  bird("Wild Turkey"),
  bird("Bohemian Waxwing", "2026-12-14"),
]);
assert.equal(test.selected.id, "wild-turkey");
assert.equal(test.alternates.length, 1);
assert.match(test.prompt, /Otsego County/);
assert.doesNotMatch(
  JSON.stringify(test),
  /private|location|longitude|latitude|locId|observerId/,
);
assert.equal(dry([bird("<bad>"), bird("Bird / 1234")]).selected, null);
assert.equal(addEntry(dry([bird()]), first, model, [])[0].title, first.title);
assert.throws(() => addEntry(test, first, model, [first]));
assert.throws(() => checkLibrary([first, first], { verifyFiles: false }));
assert.throws(() => checkLibrary([{ ...first, location: "private" }]));
const report = fieldReports(
  {
    status: "current",
    asOfDate: today,
    windowStart: "2026-12-02",
    windowEnd: today,
    sourceStatus: { iNaturalist: "ok", usaNpn: "ok" },
    regions: [
      {
        id: "detroit",
        phases: [
          {
            group: "plants",
            name: "Fruits and seeds",
            id: "fruiting",
            species: [
              {
                source: "inaturalist",
                name: "winterberry holly",
                date: "2026-12-11",
              },
            ],
          },
        ],
      },
    ],
  },
  null,
  "detroit",
  today,
);
assert.equal(
  plan({ today, regions: { detroit: report }, entries: [] }).reason,
  "no-new-subject",
);
const berry = {
  ...first,
  subject: "winterberry holly",
  region: "detroit",
  phase: "fruiting",
};
assert.equal(
  weeklyIllustration("detroit", today, report, [berry]).record.source,
  "iNaturalist",
);
assert.equal(
  weeklyIllustration("detroit", today, report, [
    { ...berry, phase: "flowering" },
  ]),
  null,
);
assert.equal(illustrationRecords("lansing", today, report).length, 0);
const result = await collect(new Date("2026-12-17T02:00:00Z"), async (id) => {
  if (id === "marquette") throw Error("test outage");
  return sample(id, [bird("Common Goldeneye")]);
});
assert.equal(result.today, today);
assert.deepEqual(result.unavailable, ["marquette"]);
assert.ok(result.covered.length >= places.length - 1);
// Exercise the complete encoder using a local image. Never contact a paid endpoint.
let calls = 0;
const send = async () => {
  calls++;
  throw Error("Unexpected network call");
};
await draw(dry([bird()], [first]), { send });
await assert.rejects(requestImage("test", null, send));
assert.equal(calls, 0);
await assert.rejects(
  requestImage(
    "test",
    "dummy",
    async () =>
      new Response(
        JSON.stringify({
          error: { code: "private details", message: "private details" },
        }),
        { status: 429 },
      ),
  ),
  (e) => e.message.includes("429") && !e.message.includes("private"),
);
await assert.rejects(
  requestImage(
    "test",
    "dummy",
    async () => new Response(JSON.stringify({ data: [{ b64_json: "AAAA" }] })),
  ),
  /Unexpected API image/,
);
const fixture = library.find(
  (item) => item.subject === "Black-capped Chickadee",
);
assert.equal(
  weeklyIllustration(
    "houghton",
    today,
    { sample: sample("houghton", [bird(fixture.subject)]) },
    [fixture],
  ).title,
  fixture.title,
);
for (const phase of JSON.parse(
  readFileSync("data/michigan-observation-regions.json"),
).phenophases)
  assert.ok(
    noteFor({ id: "example", phase: phase.id, subject: "example" }, today)
      .paragraphs[0],
  );
if (spawnSync("convert", ["-version"]).status === 0) {
  const image = spawnSync(
    "convert",
    ["public/almanac/field/black-capped-chickadee.webp", "png:-"],
    { maxBuffer: 8000000 },
  );
  assert.equal(image.status, 0);
  const future = "2091-12-15";
  const dryRun = plan({
    today: future,
    regions: {
      gaylord: {
        sample: sample("gaylord", [bird("Example Warbler", future)], future),
      },
    },
  });
  let writes = 0;
  const result = await draw(dryRun, {
    key: "dummy",
    send: async (url, options) => {
      calls++;
      assert.equal(url, "https://api.openai.com/v1/images/generations");
      assert.equal(JSON.parse(options.body).n, 1);
      return new Response(
        JSON.stringify({
          data: [{ b64_json: image.stdout.toString("base64") }],
        }),
      );
    },
    save: (id, bytes, entries) => {
      writes++;
      assert.equal(id, "example-warbler");
      assert.equal(entries.length, library.length + 1);
      assert.equal(bytes.toString("ascii", 8, 12), "WEBP");
      assert.ok(bytes.length <= 512 * 1024);
      verify(bytes, "Example Warbler");
    },
  });
  assert.equal(result.status, "generated");
  assert.equal(calls, 1);
  assert.equal(writes, 1);
}
const code = readFileSync("lib/field-illustrations.mjs", "utf8");
assert.doesNotMatch(code, /fetch\(|process\.env|api\.openai|node:fs/);
console.log(
  "PASS weekly illustration dates, scope, original plates, reuse, review, outages, privacy and seasonal fallback",
);

assert.equal(works.length, 36 + library.length);
assert.equal(new Set(works.map(w => w.id)).size, works.length);
assert.equal(new Set(works.map(w => w.src)).size, works.length);
for (const { season } of seasons) {
  verify(readFileSync("public/almanac/" + season.toLowerCase() + ".webp"), sheetTitle(season));
}
for (const w of works) {
  const bytes = readFileSync("public" + w.src);
  const raw = verify(bytes, w.subject);
  assert.throws(() => verify(raw, w.subject));
  assert.throws(() => verify(bytes, w.subject + " altered"));
  if (!field.includes(w)) {
    assert.equal(raw.readUInt16LE(26), w.width);
    assert.equal(raw.readUInt16LE(28), w.height);
  }
  const item = structured["@graph"][1].image.find(i => i.contentUrl === site + w.src);
  assert.equal(item.creditText, credit);
  assert.equal(item.contributor["@id"], person);
  assert.ok(imageMap.includes("<image:loc>" + item.contentUrl + "</image:loc>"));
  assert.ok(w.alt && !w.alt.includes("Chris Izworski"));
}
console.log("PASS original and derived files, exact metadata, gallery and sitemap for", works.length, "illustrations");
