// Read-only planning is safe to run without a key. The paid worker is separate.
import { verify } from "./credit-webp.mjs";
import { special } from "./field-drawing-notes.mjs";
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
import library from "../data/field-illustrations/library.json" with { type: "json" };
import geography from "../data/michigan-phenophase-geography.json" with { type: "json" };
import config from "../data/michigan-observation-regions.json" with { type: "json" };
import { places, essayFor } from "../lib/almanac.mjs";
import { birdArea } from "../lib/bird-areas.mjs";
import { fieldReports } from "../lib/field-week.mjs";
import { normalizeGeographyArchive } from "../lib/michigan-phenophase-geography.mjs";
import {
  fresh,
  illustrationRecords,
  subjectKey,
  validDay,
} from "../lib/field-illustrations.mjs";

const root = "public/almanac/field/";
const phases = new Set([
  "county-birds",
  ...config.phenophases.map((p) => p.id),
]);
const seasonSubjects = new Set(
  places.flatMap((area) =>
    [12, 4, 7, 10].map((m) => subjectKey(essayFor(area, m).caption)),
  ),
);
// Additional common names for the actual subjects on the original 36 plates.
for (const name of [
  "winterberry holly",
  "American winterberry",
  "Wild red columbine",
  "Ruby-throated Hummingbird",
  "Canada columbine",
  "large-flowered trillium",
  "white trillium",
  "Monarch butterfly",
  "Mallard",
  "Sandhill Crane",
  "Monarch",
  "redwing",
  "Eastern white pine",
  "common milkweed",
  "swamp milkweed",
  "larch",
  "staghorn sumac",
  "red maple",
  "American larch",
  "common firefly",
])
  seasonSubjects.add(subjectKey(name));

export function checkLibrary(entries = library, { verifyFiles = true } = {}) {
  const files = new Set();
  const notes = new Set();
  const weeks = new Set();
  for (const item of entries) {
    const key = subjectKey(item.subject);
    assert.ok(
      /^[a-z][a-z0-9-]{1,79}$/.test(key) && !seasonSubjects.has(key),
      "Already illustrated or invalid subject: " + key,
    );
    assert.ok(places.includes(item.region) && phases.has(item.phase));
    assert.ok(
      Array.isArray(item.months) &&
        item.months.length &&
        item.months.every((m) => Number.isInteger(m) && m >= 1 && m <= 12),
    );
    assert.ok(item.months.includes(Number(item.origin.added.slice(5, 7))));
    assert.ok(
      fresh(item.origin.observed, item.origin.added),
      "Illustration requires recent dated evidence",
    );
    assert.ok(
      item.phase === "county-birds"
        ? item.origin.source === "eBird"
        : ["USA-NPN", "iNaturalist"].includes(item.origin.source),
    );
    const keys = [
      "alt",
      "months",
      "origin",
      "paragraphs",
      "phase",
      "region",
      "revisit",
      "subject",
      "title",
    ];
    if (item.closer) keys.push("closer");
    assert.deepEqual(Object.keys(item).sort(), keys.sort());
    assert.deepEqual(Object.keys(item.origin).sort(), [
      "added",
      "model",
      "observed",
      "source",
    ]);
    assert.match(item.origin.model, /^gpt-image-[a-z0-9.-]+$/);
    assert.ok(
      Array.isArray(item.paragraphs) &&
        item.paragraphs.length === (item.closer ? 2 : 1),
    );
    for (const v of [
      item.subject,
      item.alt,
      item.title,
      ...item.paragraphs,
      ...(item.closer ? [item.closer] : []),
      item.revisit,
    ])
      assert.ok(
        typeof v === "string" &&
          v.trim().length > 1 &&
          v.length <= 350 &&
          !/[<>]|https?:|\d{1,3}\.\d{3,}/i.test(v),
      );
    for (const month of item.months) {
      const note = [key, item.region, item.phase, month].join("/");
      assert.ok(!notes.has(note), "Duplicate illustrated entry " + note);
      notes.add(note);
    }
    const week = weekOf(item.origin.added);
    assert.ok(!weeks.has(week), "Only one drawing per Michigan week");
    weeks.add(week);
    const filename = key + ".webp";
    assert.ok(!files.has(filename), "One permanent drawing per subject");
    files.add(filename);
    if (!verifyFiles) continue;
    const file = readFileSync(root + filename);
    assert.ok(file.length <= 512 * 1024);
    const data = verify(file, item.subject);
    assert.ok(
      data.length > 1000 &&
        data.length <= 512 * 1024 &&
        data.toString("ascii", 0, 4) === "RIFF" &&
        data.toString("ascii", 8, 12) === "WEBP",
    );
    assert.equal(data.readUInt32LE(4) + 8, data.length);
    // Verify the original static bitstream after the exact public credit check.
    assert.equal(data.toString("ascii", 12, 16), "VP8 ");
    const bytes = data.readUInt32LE(16);
    assert.equal(20 + bytes + (bytes % 2), data.length);
    assert.equal(data.toString("hex", 23, 26), "9d012a");
    const width = data.readUInt16LE(26) & 16383,
      height = data.readUInt16LE(28) & 16383;
    assert.ok(
      width >= 768 && width <= 1920 && Math.abs(width / height - 1.5) < 0.03,
      "Use a landscape 3:2 field illustration",
    );
  }
  if (verifyFiles)
    assert.deepEqual(
      files,
      new Set(existsSync(root) ? readdirSync(root) : []),
      "Orphaned or duplicate field image",
    );
  return files.size;
}
export const weekOf = (day) => Math.floor((Date.parse(day) / 86400000 + 3) / 7);

export function plan({ today, regions, entries = library }) {
  assert.ok(validDay(today));
  const week = weekOf(today);
  const reserved = new Set([
    ...seasonSubjects,
    ...entries.map((e) => subjectKey(e.subject)),
  ]);
  // Give every region a turn when multiple regions have equally fresh records.
  const priority = (area) =>
    (places.indexOf(area) - (week % places.length) + places.length) %
    places.length;
  const sightings = places
    .flatMap((area) => illustrationRecords(area, today, regions[area]))
    .sort(
      (a, b) =>
        b.day.localeCompare(a.day) ||
        priority(a.region) - priority(b.region) ||
        a.subject.localeCompare(b.subject),
    );
  const candidates = [],
    matches = [],
    seen = new Set();
  for (const r of sightings) {
    const id = subjectKey(r.subject);
    if (!/^[a-z][a-z0-9-]{1,79}$/.test(id) || !phases.has(r.phase)) continue;
    const scope =
      r.source === "eBird"
        ? birdArea(r.region).county
        : config.regions.find((x) => x.id === r.region).name;
    const entry = { ...r, id, scope };
    if (reserved.has(id)) {
      matches.push(entry);
      continue;
    }
    if (seen.has(id)) continue;
    seen.add(id);
    candidates.push(entry);
  }
  const hasNew = entries.some((e) => weekOf(e.origin.added) === week);
  // Prefer a region without a recent drawing. Only one new image per week.
  const recent = new Set(
    entries
      .filter((e) => week - weekOf(e.origin.added) < 4)
      .map((e) => e.region),
  );
  const unused = candidates.filter((r) => !recent.has(r.region));
  const pool = unused.length ? unused : candidates;
  const pick = pool.find((r) => special(r, today)) || pool[0];
  const selected = !hasNew && pick ? pick : null;
  return {
    schema: 1,
    today,
    week,
    selected,
    reason: hasNew
      ? "already-added"
      : selected
        ? "new-subject"
        : "no-new-subject",
    covered: matches,
    alternates: selected
      ? candidates.filter((x) => x.id !== selected.id).slice(0, 4)
      : [],
    prompt: selected ? brief(selected, today) : null,
  };
}
function brief(r, today) {
  const month = new Date(today + "T12:00Z").toLocaleString("en-US", {
    month: "long",
    timeZone: "America/Detroit",
  });
  const scene = special(r, today)?.scene;
  return (
    "Paint one horizontal 3:2 naturalist’s watercolor for a Michigan field almanac. Subject: " +
    r.subject +
    ". General setting: " +
    r.scope +
    ", Michigan, " +
    month +
    ". Look for a small relationship between the subject and the land. " +
    (scene ? scene + " " : "") +
    (r.phase === "county-birds"
      ? ""
      : "Depict this seasonal phase: " + r.phase + ". ") +
    "Careful natural anatomy, fine sepia hatching and translucent chestnut, green and slate washes on warm ivory paper. Show one large, natural, anatomically accurate focal subject, immediately legible on a phone. Center the subject with breathing room and allow the outer washes and distant habitat to dissolve into unpainted ivory paper. Elegant vintage American nature journal plate. No lettering, map, border, signature, people, site marker or photographic claims."
  );
}
const site = "https://phenology.chrisizworski.com";
async function getSample(region, today) {
  // Bay County has a separately reviewed notable list on the opening page.
  if (region === "saginaw-bay") {
    const home = await fetch(site + "/", {
      redirect: "error",
      signal: AbortSignal.timeout(20000),
    });
    if (!home.ok) throw Error("Home unavailable");
    const raw = (await home.text()).match(
      /<script id="__NEXT_DATA__"[^>]*>(.*?)<\/script>/s,
    );
    const freeze = JSON.parse(raw?.[1] || "null")?.props?.pageProps
      ?.firstFreeze;
    if (freeze?.birds?.length) {
      return {
        id: region,
        asOf: freeze.asOf,
        state: "ready",
        notable: true,
        birds: freeze.birds.map(({ name, date, reviewed }) => ({
          name,
          date,
          reviewed,
        })),
      };
    }
  }
  const response = await fetch(site + "/api/region-birds?region=" + region, {
    redirect: "error",
    signal: AbortSignal.timeout(18000),
  });
  if (!response.ok) throw Error("County unavailable");
  const sample = await response.json();
  if (
    sample?.id !== region ||
    sample.asOf !== today ||
    !["empty", "ready"].includes(sample.state) ||
    !Array.isArray(sample.birds)
  )
    throw Error("County or date mismatch");
  return sample;
}

export async function collect(now = new Date(), reader = getSample) {
  const today = now.toLocaleDateString("en-CA", {
    timeZone: "America/Detroit",
  });
  const normalized = normalizeGeographyArchive(geography, now);
  const regions = {},
    unavailable = [];
  await Promise.all(
    places.map(async (area) => {
      let sample = null;
      try {
        sample = await reader(area, today);
      } catch {
        unavailable.push(area);
      }
      if (sample?.asOf !== today && !unavailable.includes(area))
        unavailable.push(area);
      const { rows } = fieldReports(normalized, null, area, today);
      regions[area] = { rows, sample };
    }),
  );
  return {
    ...plan({ today, regions }),
    unavailable: unavailable.sort(),
    regionalStatus: normalized?.status || "unavailable",
  };
}

// Bind the drawing to the verified regional report. The returned
// metadata contains no sightings beyond coarse geography, species and date.
export function addEntry(brief, draft, model, entries = library) {
  const { selected: r, today } = brief;
  assert.ok(r && fresh(r.day, today) && brief.week === weekOf(today));
  assert.ok(
    !entries.some((e) => weekOf(e.origin.added) === brief.week),
    "This week already has a drawing",
  );
  const key = subjectKey(r.subject);
  assert.ok(
    key === r.id &&
      !seasonSubjects.has(key) &&
      !entries.some((e) => subjectKey(e.subject) === key),
  );
  const { months, alt, title, paragraphs, closer, revisit } = draft;
  const next = [
    ...entries,
    {
      subject: r.subject,
      region: r.region,
      months,
      phase: r.phase,
      origin: { source: r.source, observed: r.day, added: today, model },
      alt,
      title,
      paragraphs,
      ...(closer ? { closer } : {}),
      revisit,
    },
  ];
  checkLibrary(next, { verifyFiles: false });
  return next;
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  const [, , cmd] = process.argv;
  if (cmd === "plan") {
    checkLibrary();
    const result = await collect();
    console.log(JSON.stringify(result, null, 2));
    if (
      result.unavailable.length === places.length &&
      result.regionalStatus !== "current"
    )
      process.exitCode = 1;
  } else if (cmd === "check") {
    console.log(
      "Verified " +
        checkLibrary() +
        " original field images and all seasonal references",
    );
  } else throw Error("Use plan or check");
}
