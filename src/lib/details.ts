export function formatDate(date?: string | null) {
  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  return new Intl.DateTimeFormat(undefined, { dateStyle: "long" }).format(new Date(`${date}T12:00:00`));
}

export function formatMinutes(minutes?: number | null) {
  if (!minutes) return null;
  return minutes >= 60 ? `${Math.floor(minutes / 60)}h${minutes % 60 ? ` ${minutes % 60}m` : ""}` : `${minutes}m`;
}

export function peopleFor(crew: { name: string; job: string }[], jobs: string[], limit = 4) {
  return [...new Set(crew.filter((person) => jobs.includes(person.job)).map((person) => person.name))].slice(0, limit);
}
