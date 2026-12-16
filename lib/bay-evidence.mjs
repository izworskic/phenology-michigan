// NDBC 45203 real-time text. UTC observation time governs every channel.
// Three hours tolerates two missed hourly updates. Do not search older rows
// for missing channels or apply a seasonal default to a missing observation.
export function readBayBuoy(text, now = new Date()) {
  if (typeof text !== "string" || !Number.isFinite(+now)) return null;
  const [labels, units, row] = text
    .trim()
    .split(/\r?\n/, 3)
    .map((s) => s.trim().split(/\s+/));
  if (
    !row ||
    labels.slice(0, 15).join(" ") !==
      "#YY MM DD hh mm WDIR WSPD GST WVHT DPD APD MWD PRES ATMP WTMP" ||
    units.slice(0, 15).join(" ") !==
      "#yr mo dy hr mn degT m/s m/s m sec sec degT hPa degC degC" ||
    row.length !== labels.length
  )
    return null;
  const date = row.slice(0, 5).join(" ");
  if (!/^\d{4}( \d{2}){4}$/.test(date)) return null;
  const [year, month, day, hour, minute] = row.slice(0, 5).map(Number);
  const stamp = Date.UTC(year, month - 1, day, hour, minute);
  const observedAt = new Date(stamp).toISOString();
  if (
    observedAt.slice(0, 16).replace(/[-T:]/g, " ") !== date ||
    stamp > +now ||
    +now - stamp > 3 * 3600000
  )
    return null;
  const field = (index, min, max, transform) => {
    if (!/^-?\d+(?:\.\d+)?$/.test(row[index])) return null;
    const n = Number(row[index]);
    return n >= min && n <= max ? transform(n) : null;
  };
  const fahrenheit = (c) => Math.round((c * 9) / 5 + 32);
  return {
    observedAt,
    windDirDeg: field(5, 0, 360, (n) => n),
    windMph: field(6, 0, 100, (n) => Math.round(n * 22.3694) / 10),
    waveFt: field(8, 0, 40, (n) => Math.round(n * 32.8084) / 10),
    airTempF: field(13, -70, 60, fahrenheit),
    waterTempF: field(14, -2, 40, fahrenheit),
  };
}

// First Freeze owns the date, bank age and physical limits on the two grids.
// Keep its historical values available only on the explicitly dated journey.
export function bayEvidence(buoy, daily, freeze) {
  const ice = freeze.ice.kind === "recent-reference";
  const surface = freeze.surface.kind === "recent-reference";
  return {
    ...buoy,
    iceConc: ice ? daily.iceConc : null,
    iceDate: ice ? freeze.ice.date : null,
    glseaF: surface ? daily.glseaF : null,
    glseaDate: surface ? freeze.surface.date : null,
  };
}

export function sevenDayFrostClear(forecast) {
  const lows = forecast?.lows;
  return (
    Array.isArray(lows) &&
    lows.length === 7 &&
    Array.from(lows).every((n) => Number.isFinite(n) && n > 36 && n <= 130) &&
    Array.isArray(forecast.frost) &&
    forecast.frost.length === 0
  );
}
