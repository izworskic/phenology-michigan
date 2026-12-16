// Only allow a known guide selection as a return destination. A chapter using
// different forecast regions must never inherit an unsupported forecast ID.
import { months, validRegion } from "./field-week.mjs";

export function fromGuide(href, area, period = "now") {
  if (!/^\/[a-z-]/.test(href)) return href;
  const [path, anchor] = href.split("#");
  return (
    path +
    (path.includes("?") ? "&" : "?") +
    "guide=" +
    validRegion(area) +
    "." +
    period +
    (anchor ? "#" + anchor : "")
  );
}
export function backToGuide(value) {
  if (typeof value !== "string") return "/";
  const [id, period, ...extra] = value.split(".");
  if (
    !id ||
    id !== validRegion(id) ||
    extra.length ||
    !["now", "next", ...months].includes(period)
  )
    return "/";
  return (
    "/?region=" +
    id +
    (period === "now" ? "" : "&period=" + period) +
    "#field-week"
  );
}
