import React, { useEffect, useRef, useState } from "react";
import {
  fieldWindow,
  fieldReports,
  routeFor,
  months,
  regions,
  shortDate,
} from "../lib/field-week.mjs";
const cues = {
  "lake-smoke": [
    "Lake smoke at dawn",
    "When cold air moves over warmer water, look for wisps rising from the surface. Check the wind and water temperature before you go.",
  ],
  frogs: [
    "Listen for spring peepers",
    "On a mild evening, pause near a wetland and listen for short, high whistles. Try one call at a time before sorting out the chorus.",
  ],
  fireflies: [
    "Watch the grass at dusk",
    "On a warm, still evening, watch the darker edge of a field. Give your eyes time to adjust and follow one flash at a time.",
  ],
  trillium: [
    "Follow the trillium bloom",
    "On a woodland walk, compare tightly folded buds with flowers that have opened. Check the regional flowering history before a longer trip.",
  ],
  blooms: [
    "What’s still in bloom?",
    "Look for a dated report from the garden you plan to visit. A festival date alone can’t tell you how many flowers have opened.",
  ],
  "leaf-change": [
    "Follow one tree into fall",
    "Pick a tree you pass often. Look for the first change at the crown, then check which branches still hold their leaves next week.",
  ],
  frost: [
    "Look for frost at first light",
    "Check the outlook for a clear, quiet dawn. Compare the grass in the shade with the first patch of ground to catch the sun.",
  ],
  waterfowl: [
    "Scan the marsh for moving flocks",
    "From a public overlook, check the edge of the reeds and the open water. Compare the birds feeding there with those flying through.",
  ],
  salamanders: [
    "Look for the first spring rains",
    "Follow the thaw and the evening rain forecast. Look for an organized spring walk before heading out.",
  ],
  woodcock: [
    "Listen for woodcock at dusk",
    "Listen for a low, nasal call from an open field, followed by a twitter as the bird climbs. Learn the sound before you go.",
  ],
  hummingbirds: [
    "Watch for the first hummingbirds",
    "Clean your feeder and check regional spring reports. Record the first bird you see in your own yard.",
  ],
};
const photographs = {
  woodcock: [
    "/woodcock-media/woodcock-ground.webp",
    "American woodcock standing among fallen pine needles",
    "Kentucky · Mar 2022",
    "Rev. Lee A. Payne, Jr.",
    "https://www.inaturalist.org/observations/108886506",
    "CC BY 4.0",
    "https://creativecommons.org/licenses/by/4.0/",
  ],
  "lake-smoke": [
    "/lake-smoke/lake-smoke-hero.jpg",
    "Fog lifting above a snowy Great Lakes shoreline",
    "Lake Michigan · Jan 2014",
    "Edward Stojakovic",
    "https://commons.wikimedia.org/wiki/File:Steaming_Lake_Michigan_(11809462446).jpg",
    "CC BY 2.0",
    "https://creativecommons.org/licenses/by/2.0/",
  ],
  frogs: [
    "/frog-media/photos/peeper.webp",
    "A tan spring peeper on a green leaf",
    "Northern spring peeper",
    "Sara L Giles",
    "https://www.inaturalist.org/observations/60547728",
    "CC0",
    "https://creativecommons.org/publicdomain/zero/1.0/",
  ],
};
function Plate({ watch }) {
  const photo = photographs[watch.id];
  const [failed, setFailed] = useState(false);
  const image = useRef(null);
  useEffect(() => {
    // A server-rendered image can fail before React attaches its error handler.
    const img = image.current;
    if (img?.complete && !img.naturalWidth) setFailed(true);
  }, []);
  if (!photo || failed)
    return (
      <div className="fw-span">
        <span>Usual Michigan window</span>
        <strong>
          {shortDate("2025-" + watch.start)} – {shortDate("2025-" + watch.end)}
        </strong>
        <div aria-hidden="true">
          {months.map((m, i) => (
            <b
              key={m}
              className={
                fieldWindow("2025-01-01", m).watches.some(
                  (w) => w.id === watch.id,
                )
                  ? "fw-mark"
                  : ""
              }
            >
              {m[0]}
            </b>
          ))}
        </div>
        <small>Timing varies by weather and location.</small>
      </div>
    );
  return (
    <figure>
      <img
        ref={image}
        src={photo[0]}
        alt={photo[1]}
        onError={() => setFailed(true)}
      />
      <figcaption>
        {photo[2]} · <a href={photo[4]}>{photo[3]}</a> ·{" "}
        <a href={photo[6]}>{photo[5]}</a> · cropped
      </figcaption>
    </figure>
  );
}
const focus = [
  "lake-smoke",
  "lake-smoke",
  "frogs",
  "frogs",
  "trillium",
  "fireflies",
  "fireflies",
  "fireflies",
  "leaf-change",
  "waterfowl",
  "frost",
  "lake-smoke",
];
export default function FieldWeek({
  today,
  geography,
  countyBirds,
  region,
  onRegion,
  openMap,
  initialPeriod = "now",
}) {
  const [period, setPeriod] = useState(initialPeriod);
  const [subject, setSubject] = useState("");
  const { label, watches } = fieldWindow(today, period);
  const target =
    focus[
      months.includes(period)
        ? months.indexOf(period)
        : Number(today.slice(5, 7)) - 1
    ];
  const watch =
    watches.find((e) => e.id === subject) ||
    watches.find((e) => e.id === target) ||
    watches.find((e) => e.id === "lake-smoke") ||
    watches[0];
  const { href, action, scope } = routeFor(watch, region);
  const { rows, note } = fieldReports(geography, countyBirds, region, today);
  const planning = period !== "now";
  const place = regions.find((r) => r.id === region).name;
  function changePeriod(value) {
    setSubject("");
    setPeriod(value);
  }
  return (
    <section id="field-week" className="fw" aria-label="Michigan field guide">
      <form className="fw-form" method="get" action="/#field-week">
        <div className="fw-bar">
          <label>
            Region
            <select
              name="region"
              aria-label="Field guide region"
              value={region}
              onChange={(e) => onRegion(e.target.value)}
            >
              {regions.map((r) => (
                <option value={r.id} key={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            When
            <select
              name="period"
              aria-label="Field guide time"
              value={period}
              onChange={(e) => changePeriod(e.target.value)}
            >
              <option value="now">This week</option>
              <option value="next">Next week</option>
              <optgroup label="Usual month">
                {months.map((m) => (
                  <option key={m}>{m}</option>
                ))}
              </optgroup>
            </select>
          </label>
        </div>
        <noscript>
          <style>
            {".fw-choices,.fw-map,.fw-return button{display:none!important}"}
          </style>
          <button type="submit">Show field guide →</button>
        </noscript>
      </form>
      <div role="status" className="fw-sr">
        {place}, {label}. {cues[watch.id][0]}.{" "}
        {planning
          ? "Calendar only"
          : note || rows[0]?.name || "No recent sample"}
      </div>
      <div className="fw-feature" id="watch-subject">
        <Plate key={watch.id} watch={watch} />
        <div className="fw-text">
          <div className="fw-kicker">
            {planning ? "Usual timing" : "What to watch"} <i /> {label}
          </div>
          <h2>{cues[watch.id][0]}</h2>
          <p>{cues[watch.id][1]}</p>
          <small>
            {scope} · {planning ? "Calendar only" : "Seasonal cue"}
          </small>
          <a className="fw-cta" href={href}>
            {action} <span aria-hidden="true">→</span>
          </a>
        </div>
      </div>
      {planning && (
        <div className="fw-return">
          <span>Planning view. Trackers open on their own dates.</span>
          <button
            type="button"
            onClick={() => {
              changePeriod("now");
              document.querySelector(".fw-bar select")?.focus();
            }}
          >
            Back to this week
          </button>
        </div>
      )}
      {watches.length > 1 && (
        <div
          className="fw-choices"
          role="group"
          aria-label="Choose a seasonal subject"
        >
          {watches.map((w) => (
            <button
              key={w.id}
              type="button"
              aria-pressed={watch.id === w.id}
              onClick={() => {
                setSubject(w.id);
                document
                  .getElementById("watch-subject")
                  ?.scrollIntoView({ block: "nearest" });
              }}
            >
              {w.title}
            </button>
          ))}
        </div>
      )}
      {!planning && (
        <div className="fw-reports">
          <div className="fw-side">
            <h3>Field reports</h3>
            <p>{place}</p>
          </div>
          <div className="fw-log">
            {rows.slice(0, 3).map((r, i) => (
              <div className="fw-row" key={i}>
                <time dateTime={r.date}>{shortDate(r.date)}</time>
                <div>
                  <strong>{r.name}</strong>
                  <small>
                    {r.detail} · <a href={r.link}>{r.source}</a>
                  </small>
                </div>
              </div>
            ))}
            {note && <p>{note}</p>}
            {!rows.length && !note && (
              <p>
                No recent entries in this sample. Wildlife and plants can go
                unreported.
              </p>
            )}
          </div>
          {openMap && (
            <button type="button" className="fw-map" onClick={openMap}>
              Region map <span aria-hidden="true">→</span>
            </button>
          )}
        </div>
      )}
    </section>
  );
}
