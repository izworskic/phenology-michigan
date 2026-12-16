// USGS continuous values. Keep the existing gauges and the two-day comparison.
// https://api.waterdata.usgs.gov/ogcapi/v0/collections/continuous/schema
const HOUR = 3600000;
export function riverURL(rivers, now = new Date()) {
  const url = new URL(
    "https://api.waterdata.usgs.gov/ogcapi/v0/collections/continuous/items",
  );
  const start =
    new Date(Math.floor(+now / HOUR) * HOUR - 48 * HOUR)
      .toISOString()
      .slice(0, 13) + ":00:00Z";
  url.search = new URLSearchParams({
    monitoring_location_id: rivers.map((r) => "USGS-" + r.site).join(","),
    parameter_code: "00060,00010",
    datetime: start + "/..",
    limit: "2000",
    f: "json",
  });
  return url.href;
}

function sample(row, now) {
  if (
    !row ||
    row.statistic_id !== "00011" ||
    !["Approved", "Provisional"].includes(row.approval_status)
  )
    return null;
  if (
    row.qualifier != null ||
    typeof row.time_series_id !== "string" ||
    !row.time_series_id
  )
    return null;
  const iso = row.time;
  if (
    typeof iso !== "string" ||
    !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?(?:Z|\+00:00)$/.test(iso)
  )
    return null;
  const at = Date.parse(iso);
  if (
    !Number.isFinite(at) ||
    new Date(at).toISOString().slice(0, 19) !== iso.slice(0, 19) ||
    at > +now ||
    +now - at > 49 * HOUR
  )
    return null;
  if (
    !["string", "number"].includes(typeof row.value) ||
    !/^-?\d+(\.\d+)?$/.test(String(row.value))
  )
    return null;
  const value = Number(row.value);
  if (row.parameter_code === "00060" && row.unit_of_measure === "ft^3/s") {
    // Flow at the Saginaw gauge can reverse. Do not turn a signed reading into slack water.
    if (
      Math.abs(value) > 1000000 ||
      value === -999999 ||
      value === -9999 ||
      (value < 0 && row.monitoring_location_id !== "USGS-04157005")
    )
      return null;
  } else if (row.parameter_code === "00010" && row.unit_of_measure === "degC") {
    if (value < -2 || value > 40) return null;
  } else return null;
  return {
    at,
    value,
    series: row.time_series_id,
    provisional: row.approval_status === "Provisional",
  };
}
function channel(rows, now) {
  if (!rows?.length) return null;
  rows.sort((a, b) => b.at - a.at);
  const first = rows[0];
  if (
    +now - first.at > 3 * HOUR ||
    rows.some(
      (r) =>
        r.at === first.at &&
        (r.series !== first.series || r.value !== first.value),
    )
  )
    return null;
  return first;
}
export function riverEvidence(payload, rivers, now = new Date()) {
  const groups = new Map();
  const list = payload?.features;
  const complete =
    Number.isFinite(+now) &&
    payload?.type === "FeatureCollection" &&
    Array.isArray(list) &&
    list.length <= 2000 &&
    payload.numberReturned === list.length &&
    Array.isArray(payload.links) &&
    !payload.links.some((l) => l?.rel === "next");
  if (complete)
    for (const item of list) {
      const row = item?.properties;
      const value = sample(row, now);
      if (!value) continue;
      const key = row.monitoring_location_id + ":" + row.parameter_code;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(value);
    }
  return rivers.map(({ id, name, note, hatchOffset, site }) => {
    const key = "USGS-" + site + ":";
    const flows = groups.get(key + "00060") || [];
    const q = channel(flows, now),
      t = channel(groups.get(key + "00010"), now);
    let trend = null;
    if (q && id !== "saginaw" && q.value >= 0) {
      const old = flows
        .filter(
          (x) =>
            x.series === q.series && Math.abs(q.at - x.at - 48 * HOUR) <= HOUR,
        )
        .sort(
          (a, b) =>
            Math.abs(q.at - a.at - 48 * HOUR) -
            Math.abs(q.at - b.at - 48 * HOUR),
        )[0];
      if (
        old?.value > 0 &&
        !flows.some(
          (x) =>
            x.at === old.at && x.series === old.series && x.value !== old.value,
        )
      ) {
        const change = (q.value - old.value) / old.value;
        trend =
          change > 0.08 ? "rising" : change < -0.08 ? "dropping" : "steady";
      }
    }
    return {
      id,
      name,
      note,
      hatchOffset,
      site,
      flow: q ? Math.round(q.value) : null,
      temp: t ? Math.round(t.value * 10) / 10 : null,
      trend,
      flowAt: q ? new Date(q.at).toISOString() : null,
      tempAt: t ? new Date(t.at).toISOString() : null,
      flowProvisional: q?.provisional ?? null,
      tempProvisional: t?.provisional ?? null,
    };
  });
}
