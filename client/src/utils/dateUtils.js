const MS_PER_DAY = 24 * 60 * 60 * 1000;

export function getTodayIso(timezone) {
  try {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: timezone || undefined,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date());
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}

export function getDaysRemaining(examDateIso, timezone) {
  if (!examDateIso) return null;
  const todayIso = getTodayIso(timezone);
  const [ey, em, ed] = examDateIso.split("-").map(Number);
  const [ty, tm, td] = todayIso.split("-").map(Number);
  if (!ey || !em || !ed || !ty || !tm || !td) return null;

  const examUtc = Date.UTC(ey, em - 1, ed);
  const todayUtc = Date.UTC(ty, tm - 1, td);
  return Math.round((examUtc - todayUtc) / MS_PER_DAY);
}

export function formatDaysRemaining(examDateIso, timezone) {
  const days = getDaysRemaining(examDateIso, timezone);
  if (days === null) return "";
  if (days < 0) return "Exam passed";
  if (days === 0) return "Exam today";
  if (days === 1) return "1 day remaining";
  return `${days} days remaining`;
}
