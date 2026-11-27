import express from "express";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const app = express();
const KEY = process.env.TMDB_API_KEY || "";
const PLAYER = process.env.LICENSED_PLAYER_URL_TEMPLATE || "";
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

app.get("/api/config", (_q, res) => res.json({ hasKey: !!KEY, hasPlayer: !!PLAYER }));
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
  if (!PLAYER) return res.json({ url: null });
  res.json({ url: PLAYER.replace("{type}", type(q.params.type)).replace("{id}", encodeURIComponent(q.params.id)) });
});

const dist = path.join(path.dirname(fileURLToPath(import.meta.url)), "../dist");
if (existsSync(dist)) {
  app.use(express.static(dist));
  app.get("*", (_q, res) => res.sendFile(path.join(dist, "index.html")));
}
app.listen(process.env.PORT || 3001, () => console.log("keyframe api on", process.env.PORT || 3001));
