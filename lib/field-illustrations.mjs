// The browser only matches a checked-in drawing to an already visible record.
// Keep generation, collection and the archive of prompts outside the request path.
import library from "../data/field-illustrations/library.json" with { type: "json" };
import { birdArea } from "./bird-areas.mjs";

export const subjectKey = (name) =>
  String(name)
    .normalize("NFKD")
    .replace(/\p{Mark}/gu, "")
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

export function validDay(d) {
  return (
    typeof d === "string" &&
    /^\d{4}-\d\d-\d\d$/.test(d) &&
    Number.isFinite(Date.parse(d)) &&
    new Date(d).toISOString().slice(0, 10) === d
  );
}
export const fresh = (day, today) =>
  validDay(day) &&
  validDay(today) &&
  day <= today &&
  Date.parse(today) - Date.parse(day) < 7 * 86400000;

// Use the same county list as the reader, including its review rules. Plant,
// insect and call records must match their actual phase as well as species.
export function illustrationRecords(region, today, reports) {
  if (!reports || !birdArea(region) || !validDay(today)) return [];
  const { sample, rows = [] } = reports;
  const candidates = [];
  if (
    sample?.id === region &&
    sample.state === "ready" &&
    sample.asOf === today &&
    Array.isArray(sample.birds)
  ) {
    for (const bird of sample.birds) {
      if (
        !bird ||
        bird.reviewed === false ||
        (sample.notable && bird.reviewed !== true)
      )
        continue;
      candidates.push({
        subject: bird.name,
        region,
        phase: "county-birds",
        day: bird.date,
        source: "eBird",
      });
    }
  }
  for (const item of rows) {
    if (
      item.region !== region ||
      !item.phase ||
      !["USA-NPN", "iNaturalist"].includes(item.source)
    )
      continue;
    candidates.push({
      subject: item.name,
      region,
      phase: item.phase,
      day: item.date,
      source: item.source,
    });
  }
  return candidates.filter(
    (r) =>
      fresh(r.day, today) &&
      typeof r.subject === "string" &&
      /^[\p{L}][\p{L} .’'-]{1,79}$/u.test(r.subject) &&
      subjectKey(r.subject),
  );
}

export function weeklyIllustration(region, today, reports, entries = library) {
  const month = Number(today?.slice(5, 7));
  const records = illustrationRecords(region, today, reports);
  if (!records.length) return null;
  const eligible = [];
  for (const entry of entries) {
    if (
      entry.region !== region ||
      !entry.months.includes(month) ||
      entry.origin.added > today
    )
      continue;
    const key = subjectKey(entry.subject);
    const record = records
      .filter((r) => subjectKey(r.subject) === key && r.phase === entry.phase)
      .sort((a, b) => b.day.localeCompare(a.day))[0];
    if (!record) continue;
    eligible.push({ entry, key, record });
  }
  // New additions get the first week. Rotate older matches once per Michigan
  // calendar week, so a returning bird can earn its place again next year.
  if (!eligible.length) return null;
  eligible.sort(
    (a, b) =>
      b.entry.origin.added.localeCompare(a.entry.origin.added) ||
      a.key.localeCompare(b.key),
  );
  const week = Math.floor((Date.parse(today) / 86400000 + 3) / 7);
  const { entry, key, record } =
    eligible[
      fresh(eligible[0].entry.origin.added, today) ? 0 : week % eligible.length
    ];
  return {
    ...entry,
    record,
    src: "/almanac/field/" + key + ".webp",
    caption: entry.subject,
    chapter: record.phase === "county-birds" ? "birds" : "reports",
    action:
      record.phase === "county-birds"
        ? "See " + birdArea(region).county + " birds"
        : "Read the local field notes",
  };
}
