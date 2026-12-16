import catalog from "../data/natural-year-connections.json" with { type: "json" };
import config from "../data/michigan-observation-regions.json" with { type: "json" };

export const regions = config.regions;
export const months = Array.from({ length: 12 }, (_, i) =>
  new Date(Date.UTC(2025, i, 1)).toLocaleString("en-US", {
    month: "long",
    timeZone: "UTC",
  }),
);
export const validRegion = (id) =>
  regions.some((r) => r.id === id) ? id : "saginaw-bay";
const dayMs = 86400000;
const time = (day) => Date.parse(day + "T12:00:00Z");
const iso = (stamp) => new Date(stamp).toISOString().slice(0, 10);
export const shortDate = (day) =>
  new Date(time(day)).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
const calendarDate = (d) => iso(Date.UTC(2025, 0, d)).slice(5);
const includes = (day, a, b) =>
  a <= b ? day >= a && day <= b : day >= a || day <= b;
export function fieldWindow(today, period = "now") {
  const month = months.indexOf(period);
  const first =
    month < 0
      ? time(today) + (period === "next" ? 7 * dayMs : 0)
      : Date.UTC(2025, month, 1, 12);
  const count =
    month < 0 ? 7 : new Date(Date.UTC(2025, month + 1, 0)).getUTCDate();
  const days = Array.from({ length: count }, (_, i) => iso(first + i * dayMs));
  const watches = catalog.experiences
    .map((e) => ({
      ...e,
      start: calendarDate(e.startDoy),
      end: calendarDate(e.endDoy),
    }))
    .filter((e) => days.some((day) => includes(day.slice(5), e.start, e.end)));
  return {
    month: Number(days[0].slice(5, 7)),
    label:
      month < 0
        ? shortDate(days[0]) + " – " + shortDate(days.at(-1))
        : months[month],
    watches,
  };
}
const shores = {
  "saginaw-bay": ["saginaw-bay", "Saginaw Bay"],
  marquette: ["marquette", "Marquette"],
  "grand-rapids": ["grand-haven", "Grand Haven"],
  kalamazoo: ["st-joseph", "St. Joseph"],
  detroit: ["monroe", "Monroe"],
  "traverse-city": ["frankfort", "Frankfort"],
  gaylord: ["alpena", "Alpena"],
};
// The specialist calendars name different places. Carry only a known match.
const salamander = {
  detroit: "southeast",
  kalamazoo: "southwest",
  "grand-rapids": "west",
  lansing: "mid",
  "saginaw-bay": "saginaw-bay",
  "traverse-city": "northwest",
  gaylord: "northeast",
  marquette: "central-up",
  houghton: "western-up",
};
const trillium = {
  detroit: "southeast",
  kalamazoo: "southwest",
  "grand-rapids": "west",
  lansing: "central",
  "saginaw-bay": "central",
  "traverse-city": "north",
  gaylord: "north",
  marquette: "westup",
  houghton: "westup",
};
const frost = {
  detroit: "ann-arbor",
  kalamazoo: "kalamazoo",
  "grand-rapids": "grand-rapids",
  lansing: "lansing",
  "saginaw-bay": "bay-city",
  "traverse-city": "traverse-city",
  gaylord: "gaylord",
  marquette: "marquette",
};
export function routeFor(watch, region) {
  const id = validRegion(region);
  if (watch.id === "lake-smoke") {
    const shore = shores[id];
    return shore
      ? {
          href: watch.url + "?location=" + shore[0],
          action: "Check " + shore[1] + " forecast",
          scope: "Shore watch · " + shore[1],
        }
      : {
          href: watch.url,
          action: "Compare Great Lakes shores",
          scope: "Great Lakes trip idea",
        };
  }
  if (watch.id === "frost") {
    const location = frost[id];
    return {
      href: watch.url + (location ? "?location=" + location : ""),
      action: location
        ? "Check the frost outlook"
        : "Compare Michigan frost forecasts",
      scope: location ? "Local weather station" : "Michigan guide",
    };
  }
  const target =
    watch.id === "salamanders"
      ? salamander[id]
      : watch.id === "trillium"
        ? trillium[id]
        : watch.id === "woodcock"
          ? id === "houghton"
            ? "keweenaw"
            : id
          : ["frogs", "hummingbirds", "fireflies"].includes(watch.id)
            ? id
            : null;
  const local = !!target;
  return {
    href: watch.url + (local ? "?region=" + target : ""),
    action: watch.linkLabel,
    scope: local ? "Regional guide" : "Michigan guide",
  };
}
export function fieldReports(geography, countyBirds, region, today) {
  const rows = [];
  const area = geography?.regions?.find((r) => r.id === region);
  const status = geography?.status;
  const age = geography
    ? (time(today) - time(geography.asOfDate)) / dayMs
    : Infinity;
  const source = geography?.sourceStatus;
  const ok = (s) => s === "ok" || s === "partial";
  const usable = area && status === "current" && age >= 0 && age <= 2;
  const covered = usable && (ok(source?.usaNpn) || ok(source?.iNaturalist));
  const partial =
    covered &&
    (source.usaNpn !== "ok" ||
      source.iNaturalist !== "ok" ||
      source.iNaturalistCappedQueries > 0 ||
      source.iNaturalistFailedQueries > 0);
  const eligible = (day, max) =>
    typeof day === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(day) &&
    Number.isFinite(time(day)) &&
    iso(time(day)) === day &&
    day <= today &&
    time(today) - time(day) <= max * dayMs;
  if (covered)
    for (const phase of area.phases) {
      for (const item of phase.species) {
        const npn = item.source === "usa-npn";
        if (
          !eligible(item.date, 14) ||
          item.date < geography.windowStart ||
          item.date > geography.windowEnd ||
          !ok(npn ? source.usaNpn : source.iNaturalist)
        )
          continue;
        rows.push({
          name: item.name,
          region,
          phase: phase.id,
          detail: phase.name,
          group: phase.group,
          date: item.date,
          source: npn ? "USA-NPN" : "iNaturalist",
          link: npn
            ? "https://data.usanpn.org/observations/"
            : "https://www.inaturalist.org/observations?place_id=29",
        });
      }
    }
  if (region === "saginaw-bay")
    for (const bird of countyBirds || []) {
      if (eligible(bird.date, 10) && bird.name)
        rows.push({
          name: bird.name,
          group: "birds",
          detail: bird.reviewed
            ? "Bay County bird report"
            : "Bay County · awaiting review",
          date: bird.date,
          source: "eBird",
          link: "https://ebird.org/region/US-MI-017/recent",
        });
    }
  rows.sort((a, b) => b.date.localeCompare(a.date));
  const note = !covered
    ? status === "stale" || (geography && age > 2)
      ? "Regional records are overdue. Older entries are hidden."
      : "Regional records are unavailable right now."
    : partial
      ? "Some regional sources have gaps."
      : "";
  return { rows, note };
}
