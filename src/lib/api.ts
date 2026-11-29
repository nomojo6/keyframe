export interface Item {
  id: number; media_type?: "movie" | "tv" | "person";
  title?: string; name?: string; poster_path?: string | null; backdrop_path?: string | null;
  overview?: string; vote_average?: number; release_date?: string; first_air_date?: string;
  logo_path?: string | null; genre_ids?: number[]; profile_path?: string | null; known_for_department?: string;
}
export interface Page<T = Item> { page: number; total_pages: number; results: T[] }

export const img = (p: string | null | undefined, size = "w342") => (p ? `/img/${size}${p}` : "");
export const titleOf = (i: Item) => i.title || i.name || "Untitled";
export const yearOf = (i: Item) => (i.release_date || i.first_air_date || "").slice(0, 4);
export const kindOf = (i: Item, fallback: "movie" | "tv" = "movie") => (i.media_type === "tv" || i.media_type === "movie" ? i.media_type : fallback);

export class ApiError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

export async function get<T>(path: string): Promise<T> {
  const r = await fetch(`/api${path}`);
  if (!r.ok) throw new ApiError((await r.json().catch(() => ({}))).error || `Request failed (${r.status})`, r.status);
  return r.json();
}
