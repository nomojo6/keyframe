const unreleasedMovieStatus = new Set(["rumored", "planned", "in production", "post production"]);

export function futureRelease(date?: string, now = new Date()) {
  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const actual = new Date(`${date}T12:00:00`);
  if (Number.isNaN(actual.getTime())) return false;
  const today = [now.getFullYear(), String(now.getMonth() + 1).padStart(2, "0"), String(now.getDate()).padStart(2, "0")].join("-");
  return date > today;
}

export function movieAwaitingRelease(date?: string, status?: string) {
  return futureRelease(date) || (!date && unreleasedMovieStatus.has(status?.trim().toLowerCase() ?? ""));
}

export function releaseNotice(date?: string) {
  if (!futureRelease(date)) return "Not released yet";
  return `Scheduled for ${new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(new Date(`${date}T12:00:00`))}`;
}
