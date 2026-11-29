import express from "express";

const app = express();
const KEY = process.env.TMDB_API_KEY || "";
const PLAYER = process.env.LICENSED_PLAYER_URL_TEMPLATE || "";
const FRAME_X_TV = process.env.PLAYBACK_PROVIDER === "framextv";
const TMDB = "https://api.themoviedb.org/3";
const cache = new Map();
const TTL = 10 * 60 * 1000;

async function tmdb(p, params = {}) {
  if (!KEY) throw Object.assign(new Error("TMDB_API_KEY is not set"), { status: 503 });
  const url = new URL(TMDB + p);
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== "") url.searchParams.set(k, String(v));
  const headers = {};
  if (KEY.length > 40) headers.Authorization = `Bearer ${KEY}`;
  else url.searchParams.set("api_key", KEY);
  const ck = url.toString().replace(KEY, "");
  const hit = cache.get(ck);
  if (hit && Date.now() - hit.t < TTL) return hit.d;
  const r = await fetch(url, { headers });
  if (!r.ok) throw Object.assign(new Error(`TMDB ${r.status}`), { status: r.status });
  const d = await r.json();
  cache.set(ck, { t: Date.now(), d });
  return d;
}

const wrap = (fn) => (req, res) => fn(req, res).then((d) => res.json(d)).catch((e) => res.status(e.status || 500).json({ error: e.message }));
const type = (t) => (t === "tv" ? "tv" : "movie");

app.get("/api/config", (_q, res) => res.json({ hasKey: !!KEY, hasPlayer: FRAME_X_TV || !!PLAYER }));
app.get("/api/trending/:type?", wrap((q) => tmdb(`/trending/${q.params.type || "all"}/${q.query.window === "day" ? "day" : "week"}`, { page: q.query.page })));
app.get("/api/list/:type/:list", wrap((q) => {
  const t = type(q.params.type);
  const allowed = t === "tv" ? ["popular", "top_rated", "on_the_air", "airing_today"] : ["popular", "top_rated", "now_playing", "upcoming"];
  if (!allowed.includes(q.params.list)) throw Object.assign(new Error("bad list"), { status: 400 });
  return tmdb(`/${t}/${q.params.list}`, { page: q.query.page });
}));
app.get("/api/genres/:type", wrap((q) => tmdb(`/genre/${type(q.params.type)}/list`)));
app.get("/api/discover/:type", wrap((q) => {
  const { genre, sort, year, page, minRating } = q.query;
  const t = type(q.params.type);
  return tmdb(`/discover/${t}`, {
    with_genres: genre, sort_by: sort || "popularity.desc", page,
    [t === "tv" ? "first_air_date_year" : "primary_release_year"]: year,
    "vote_average.gte": minRating, "vote_count.gte": 50,
  });
}));
app.get("/api/search", wrap((q) => tmdb("/search/multi", { query: q.query.q, page: q.query.page, include_adult: false })));
app.get("/api/title/:type/:id", wrap((q) => {
  const t = type(q.params.type);
  return tmdb(`/${t}/${encodeURIComponent(q.params.id)}`, { append_to_response: "credits,videos,recommendations,similar,release_dates,content_ratings,external_ids" });
}));
app.get("/api/title/tv/:id/season/:n", wrap((q) => tmdb(`/tv/${encodeURIComponent(q.params.id)}/season/${encodeURIComponent(q.params.n)}`)));
app.get("/api/person/:id", wrap((q) => tmdb(`/person/${encodeURIComponent(q.params.id)}`, { append_to_response: "combined_credits" })));
// Only returns a URL when the operator configured a source they are licensed to use.
app.get("/api/play/:type/:id", (q, res) => {
  if (FRAME_X_TV) {
    const { id, type: kind } = q.params;
    const { season, episode } = q.query;
    const isPositiveInteger = (value) => typeof value === "string" && /^[1-9][0-9]*$/.test(value);
    if (!isPositiveInteger(id) || !["movie", "tv"].includes(kind)) {
      return res.status(400).json({ error: "Invalid title type or TMDB ID" });
    }
    if (kind === "tv" && (!isPositiveInteger(season) || !isPositiveInteger(episode))) {
      return res.status(400).json({ error: "A valid season and episode are required" });
    }
    const path = kind === "tv" ? `/embed/${id}/${season}/${episode}` : `/embed/${id}`;
    const url = new URL(path, "https://framextv.cc");
    url.searchParams.set("autoplay", "1");
    url.searchParams.set("muted", "0");
    return res.json({ url: url.href });
  }
  if (!PLAYER) return res.json({ url: null });
  res.json({ url: PLAYER.replace("{type}", type(q.params.type)).replace("{id}", encodeURIComponent(q.params.id)) });
});

export default app;
