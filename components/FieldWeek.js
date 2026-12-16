import React, { useContext, useEffect, useRef, useState } from "react";
import { FieldSelection } from "./FieldSelection";
import { essayFor } from "../lib/almanac.mjs";
import { fromGuide } from "../lib/almanac-route.mjs";
import { fieldWindow, routeFor, regions, months } from "../lib/field-week.mjs";
import catalog from "../data/natural-year-connections.json";

// Keep the stories and the dated calendar separate. A winter essay can be
// about fruit or a duck even on a day when only lake smoke has a forecast.
const subjects = {
  "lake-smoke": "Lake smoke",
  frogs: "Frog calls",
  fireflies: "Firefly nights",
  trillium: "Trillium",
  blooms: "Flowering gardens",
  "leaf-change": "Saginaw Bay calendar",
  frost: "Frosty mornings",
  waterfowl: "Marsh birds",
  salamanders: "Salamanders",
  woodcock: "Woodcock at dusk",
  hummingbirds: "Hummingbirds",
};
function destination(essay, area, period) {
  if (essay.chapter === "freeze")
    return period === "now"
      ? "/?experience=first-freeze#first-freeze"
      : "/?experience=first-freeze&guide=" +
          area +
          "." +
          period +
          "#first-freeze";
  if (essay.chapter === "berry")
    return "/?region=detroit&view=history&archiveRegion=detroit&year=2026&date=2026-12-16#living-season";
  if (["birds", "reports"].includes(essay.chapter))
    return period === "now"
      ? "#living-season"
      : "/?region=" + area + "#living-season";
  const watch = catalog.experiences.find((w) => w.id === essay.chapter);
  const call =
    essay.chapter === "frogs"
      ? essay.season === "Summer"
        ? "#frog-green"
        : "#frog-peeper"
      : "";
  return fromGuide(routeFor(watch, area).href + call, area, period);
}

function Plate({ essay }) {
  const [failed, setFailed] = useState(false);
  const image = useRef(null);
  useEffect(() => {
    const img = image.current;
    if (img?.complete && !img.naturalWidth) setFailed(true);
  }, []);
  if (failed) return null;
  return (
    <figure className="al-plate">
      <span
        className="al-crop"
        style={{ "--col": essay.slot % 3, "--row": Math.floor(essay.slot / 3) }}
      >
        <img
          ref={image}
          src={"/almanac/" + essay.season.toLowerCase() + ".webp"}
          width="1536"
          height="1024"
          alt={essay.illustration}
          onError={() => setFailed(true)}
        />
      </span>
      <figcaption>Field illustration · {essay.caption}</figcaption>
    </figure>
  );
}

export default function FieldWeek({
  today,
  region,
  onRegion,
  period,
  setPeriod,
}) {
  const { label, watches, month } = fieldWindow(today, period);
  const { setLens } = useContext(FieldSelection);
  const essay = essayFor(region, month);
  const href = destination(essay, region, period);
  const planning = period !== "now";
  const place = regions.find((r) => r.id === region).name;
  const leaves = essay.chapter === "leaf-change";
  const other = watches.filter((w) => w.id !== essay.chapter);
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
              onChange={(e) => setPeriod(e.target.value)}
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
            {".rg-switch,.rg-more,.fw-return button{display:none!important}"}
          </style>
          <button type="submit">Show field guide →</button>
        </noscript>
      </form>
      <div role="status" className="fw-sr">
        {place}, {label}. {essay.title}.{" "}
        {planning ? "Usual season" : "Reports below"}.
      </div>
      {planning && (
        <div className="fw-return">
          <span>
            {period === "next" ? "For a return visit" : "A page for " + period}{" "}
            · Reports and forecasts keep their own dates.
          </span>
          <button
            type="button"
            onClick={() => {
              setPeriod("now");
              document.querySelector(".fw-bar select")?.focus();
            }}
          >
            Back to this week
          </button>
        </div>
      )}
      <article
        id="watch-subject"
        className="al-page"
        key={region + period}
        aria-labelledby="al-title"
      >
        <div className="al-spread">
          <Plate essay={essay} />
          <div className="al-copy">
            <div className="al-eyebrow">
              {essay.season} · {label}
            </div>
            <h2 id="al-title">{essay.title}</h2>
            {essay.paragraphs.map((line) => (
              <p key={line}>{line}</p>
            ))}
            <p className="al-last">
              {period === "next" && !leaves ? essay.revisit : essay.closer}
            </p>
            {leaves ? (
              <details className="al-leaf">
                <summary className="fw-cta">
                  {essay.action}
                  <span aria-hidden="true">+</span>
                </summary>
                <p>{essay.revisit}</p>
              </details>
            ) : (
              <a
                className="fw-cta"
                href={href}
                onClick={
                  href === "#living-season" ? () => setLens("now") : undefined
                }
              >
                {planning &&
                href.endsWith("#living-season") &&
                essay.chapter !== "berry"
                  ? "See current reports for " + place
                  : essay.action}
                <span aria-hidden="true">→</span>
              </a>
            )}
          </div>
        </div>
        {other.length > 0 && (
          <nav className="al-more" aria-label="Other seasonal chapters">
            <span>Also in season</span>
            {other.map((w) => {
              const target = routeFor(w, region);
              return (
                <a href={fromGuide(target.href, region, period)} key={w.id}>
                  {w.id === "lake-smoke"
                    ? target.scope.startsWith("Shore")
                      ? "Lake smoke · " + target.scope.split(" · ")[1]
                      : "Lake smoke · Great Lakes"
                    : w.id === "frost" && target.scope === "Michigan guide"
                      ? "Michigan frost map"
                      : subjects[w.id]}
                </a>
              );
            })}
          </nav>
        )}
      </article>
    </section>
  );
}
