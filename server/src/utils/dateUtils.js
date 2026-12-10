const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

export function parseIsoDate(isoDate) {
  if (!ISO_DATE_RE.test(isoDate)) {
    throw new Error(`Invalid ISO date: ${isoDate}`);
  }
  const [year, month, day] = isoDate.split("-").map(Number);
  return Date.UTC(year, month - 1, day);
}

export function formatIsoDate(utcMs) {
  return new Date(utcMs).toISOString().slice(0, 10);
}

export function addDays(isoDate, days) {
  return formatIsoDate(parseIsoDate(isoDate) + days * MS_PER_DAY);
}

export function diffDays(fromIsoDate, toIsoDate) {
  return Math.round((parseIsoDate(toIsoDate) - parseIsoDate(fromIsoDate)) / MS_PER_DAY);
}

export function listDateRange(startIsoDate, endIsoDate) {
  const startMs = parseIsoDate(startIsoDate);
  const endMs = parseIsoDate(endIsoDate);
  if (endMs < startMs) return [];

  const dates = [];
  for (let ms = startMs; ms <= endMs; ms += MS_PER_DAY) {
    dates.push(formatIsoDate(ms));
  }
  return dates;
}

export function getTodayInTimezone(timezone = "UTC", now = new Date()) {
  try {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: timezone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(now);
  } catch {
    return now.toISOString().slice(0, 10);
  }
}
