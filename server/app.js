import express from "express";

const app = express();
const KEY = process.env.TMDB_API_KEY || "";
const PLAYER = process.env.LICENSED_PLAYER_URL_TEMPLATE || "";
const heroTrailers = new Map();
try {
  const configured = JSON.parse(process.env.HERO_TRAILER_URLS || "{}");
  for (const [title, source] of Object.entries(configured)) {
    if (!/^(movie|tv)\/[1-9]\d*$/.test(title) || typeof source !== "string") continue;
    if (URL.canParse(source) && new URL(source).protocol === "https:") heroTrailers.set(title, source);
  }
} catch {
  console.error("HERO_TRAILER_URLS must be a JSON object");
}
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

app.get("/api/config", (_q, res) => res.json({ hasKey: !!KEY, hasPlayer: true }));
app.get("/api/hero-trailer/:kind/:id", (req, res) => {
  const { kind, id } = req.params;
  res.json({ url: heroTrailers.get(`${kind}/${id}`) ?? null });
});
app.get("/api/title-logo/:kind/:id", wrap(async (req) => {
  const { kind, id } = req.params;
  if (!/^(movie|tv)$/.test(kind) || !/^[1-9]\d*$/.test(id)) {
    throw Object.assign(new Error("Invalid title"), { status: 400 });
  }
  const images = await tmdb(`/${kind}/${id}/images`, { include_image_language: "en,null" });
  const logos = images.logos ?? [];
  const logo = logos.find((image) => image.iso_639_1 === "en") ?? logos.find((image) => !image.iso_639_1);
  return { path: logo?.file_path ?? null };
}));
app.get("/api/trending/:type?", wrap((q) => tmdb(`/trending/${q.params.type || "all"}/${q.query.window === "day" ? "day" : "week"}`, { page: q.query.page })));
app.get("/api/trailer-feed", wrap(async () => {
  const trending = await tmdb("/trending/all/week");
  const candidates = trending.results.filter((item) => !item.adult && (item.media_type === "movie" || item.media_type === "tv")).slice(0, 8);
  const items = await Promise.allSettled(candidates.map(async (item) => {
    const response = await tmdb(`/${item.media_type}/${item.id}/videos`);
    const videos = response.results.filter((video) => video.site === "YouTube" && /^[\w-]{11}$/.test(video.key));
    const trailer = videos.find((video) => video.type === "Trailer" && video.official)
      ?? videos.find((video) => video.type === "Trailer")
      ?? videos.find((video) => video.type === "Teaser" && video.official);
    if (!trailer) return null;
    return { ...item, video: { key: trailer.key, name: trailer.name } };
  }));
  const ready = items.flatMap((item) => item.status === "fulfilled" && item.value ? [item.value] : []);
  if (items.length && items.every((item) => item.status === "rejected")) {
    throw Object.assign(new Error("Trailer lookup unavailable"), { status: 502 });
  }
  return { items: ready };
}));
app.get("/api/list/:type/:list", wrap((q) => {
  const t = type(q.params.type);
  const allowed = t === "tv" ? ["popular", "top_rated", "on_the_air", "airing_today"] : ["popular", "top_rated", "now_playing", "upcoming"];
  if (!allowed.includes(q.params.list)) throw Object.assign(new Error("bad list"), { status: 400 });
  return tmdb(`/${t}/${q.params.list}`, { page: q.query.page });
}));
app.get("/api/genres/:type", wrap((q) => tmdb(`/genre/${type(q.params.type)}/list`)));
const animeSeasons = { winter: ["01-01", "03-31"], spring: ["04-01", "06-30"], summer: ["07-01", "09-30"], fall: ["10-01", "12-31"] };
app.get("/api/anime/:type", wrap(async (req) => {
  const kind = type(req.params.type);
  const requestedYear = Number(req.query.year);
  const validYear = Number.isInteger(requestedYear) && requestedYear >= 1900 && requestedYear <= 2100;
  const requestedSeason = typeof req.query.season === "string" && Object.hasOwn(animeSeasons, req.query.season) ? animeSeasons[req.query.season] : null;
  const date = kind === "movie" ? "primary_release_date" : "first_air_date";
  const requestedPage = Number(req.query.page);
  const page = Number.isInteger(requestedPage) && requestedPage >= 1 && requestedPage <= 500 ? requestedPage : 1;
  const filters = {
    page, include_adult: false, with_genres: 16, with_original_language: "ja",
    sort_by: req.query.sort === "rated" ? "vote_average.desc" : req.query.sort === "recent" ? `${date}.desc` : "popularity.desc",
  };
  if (req.query.sort === "rated") filters["vote_count.gte"] = 50;
  if (validYear) {
    const [first, last] = requestedSeason ?? ["01-01", "12-31"];
    filters[`${date}.gte`] = `${requestedYear}-${first}`;
    filters[`${date}.lte`] = `${requestedYear}-${last}`;
  }
  const data = await tmdb(`/discover/${kind}`, filters);
  return { ...data, results: data.results.map((item) => ({ ...item, media_type: kind })) };
}));
app.get("/api/discover/:type", wrap((q) => {
  const { genre, sort, year, page, minRating } = q.query;
  const t = type(q.params.type);
  return tmdb(`/discover/${t}`, {
    with_genres: genre, sort_by: sort || "popularity.desc", page,
    [t === "tv" ? "first_air_date_year" : "primary_release_year"]: year,
    "vote_average.gte": minRating, "vote_count.gte": 50,
  });
}));
app.get("/api/search", wrap(async (q) => {
  const kind = q.query.type;
  const scoped = kind === "movie" || kind === "tv" || kind === "person";
  const data = await tmdb(`/search/${scoped ? kind : "multi"}`, {
    query: q.query.q, page: q.query.page, include_adult: false,
  });
  return scoped ? { ...data, results: data.results.map((item) => ({ ...item, media_type: kind })) } : data;
}));
app.get("/api/reviews/:kind/:id", wrap(async (req) => {
  const { kind, id } = req.params;
  if (!/^(movie|tv)$/.test(kind) || !/^[1-9]\d*$/.test(id)) {
    throw Object.assign(new Error("Invalid title"), { status: 400 });
  }
  const requested = Number(req.query.page);
  const page = Number.isInteger(requested) && requested >= 1 && requested <= 500 ? requested : 1;
  const path = `/${kind}/${id}`;
  const [title, reviews] = await Promise.all([
    tmdb(path, { append_to_response: "external_ids" }),
    tmdb(`${path}/reviews`, { page }).catch(() => null),
  ]);
  const externalId = title.external_ids?.imdb_id ?? title.imdb_id;
  return {
    title: {
      id: title.id, title: title.title, name: title.name, poster_path: title.poster_path,
      vote_average: title.vote_average, vote_count: title.vote_count, release_date: title.release_date,
      first_air_date: title.first_air_date, imdbId: /^tt[0-9]+$/.test(externalId ?? "") ? externalId : null,
    },
    reviews,
  };
}));
app.get("/api/title/:type/:id", wrap((q) => {
  const t = type(q.params.type);
  return tmdb(`/${t}/${encodeURIComponent(q.params.id)}`, { append_to_response: "credits,videos,recommendations,similar,release_dates,content_ratings,external_ids" });
}));
app.get("/api/title/tv/:id/season/:n", wrap((q) => tmdb(`/tv/${encodeURIComponent(q.params.id)}/season/${encodeURIComponent(q.params.n)}`)));
app.get("/api/person/:id", wrap((q) => tmdb(`/person/${encodeURIComponent(q.params.id)}`, { append_to_response: "combined_credits" })));
app.get("/api/play/:type/:id/:season?/:episode?", (q, res) => {
  const { id, season, episode } = q.params;
  const kind = type(q.params.type);
  const isEpisode = kind === "tv";
  const positiveInteger = /^[1-9]\d*$/;
  if (!positiveInteger.test(id) ||
      (isEpisode && (!season || !episode || !positiveInteger.test(season) || !positiveInteger.test(episode))) ||
      (!isEpisode && (season || episode))) {
    return res.status(400).json({ error: "Invalid title or episode" });
  }
  const template = PLAYER || (isEpisode
    ? "https://framextv.cc/embed/{id}/{season}/{episode}?autoplay=1&muted=1"
    : "https://framextv.cc/embed/{id}?autoplay=1&muted=1");
  res.json({ url: template.replaceAll("{type}", kind).replaceAll("{id}", id)
    .replaceAll("{season}", season || "").replaceAll("{episode}", episode || "") });
});

export default app;
