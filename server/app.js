import express from "express";
import { MARK_SVG, WORDMARK_PNG } from "./brand.js";

const app = express();
app.set("trust proxy", 1);

// Best-effort per-IP rate limiting (per server instance; on serverless each warm instance counts separately).
function limit(max, windowMs = 60_000) {
  const hits = new Map();
  return (req, res, next) => {
    const now = Date.now();
    const key = req.ip || "unknown";
    const entry = hits.get(key);
    if (!entry || now - entry.start > windowMs) hits.set(key, { start: now, n: 1 });
    else if (++entry.n > max) {
      res.set("Retry-After", String(Math.ceil((entry.start + windowMs - now) / 1000)));
      return res.status(429).json({ error: "Too many requests" });
    }
    if (hits.size > 5000) for (const [k, v] of hits) if (now - v.start > windowMs) hits.delete(k);
    next();
  };
}
app.use("/api", limit(240));
app.post("/api/report", limit(20), express.json({ type: () => true, limit: "4kb" }), (req, res) => {
  const { kind, detail, page, w } = req.body || {};
  console.error("[client-report]", JSON.stringify({ kind: String(kind).slice(0, 40), detail, page: String(page).slice(0, 120), w, ua: String(req.get("user-agent") || "").slice(0, 160) }).slice(0, 900));
  res.status(204).end();
});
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
// undefined means "could not find out"; null means "this title has no logo".
async function logoPath(kind, id) {
  try {
    const images = await tmdb(`/${kind}/${id}/images`, { include_image_language: "en,null" });
    const logos = images.logos ?? [];
    const logo = logos.find((image) => image.iso_639_1 === "en") ?? logos.find((image) => !image.iso_639_1);
    return logo?.file_path ?? null;
  } catch {
    return undefined;
  }
}
// Attach each featured title's logo to the list so the hero can draw it without a second round trip.
async function withLogos(data, kindOf, limit = 6) {
  const featured = (data.results ?? []).filter((item) => item.backdrop_path && kindOf(item)).slice(0, limit);
  await Promise.all(featured.map(async (item) => {
    const logo = await logoPath(kindOf(item), item.id);
    if (logo !== undefined) item.logo_path = logo;
  }));
  return data;
}
app.get("/api/title-logo/:kind/:id", wrap(async (req) => {
  const { kind, id } = req.params;
  if (!/^(movie|tv)$/.test(kind) || !/^[1-9]\d*$/.test(id)) {
    throw Object.assign(new Error("Invalid title"), { status: 400 });
  }
  const path = await logoPath(kind, id);
  if (path === undefined) throw Object.assign(new Error("Logo lookup unavailable"), { status: 502 });
  return { path };
}));
app.get("/api/trending/:type?", wrap(async (q) => {
  const fixed = q.params.type === "tv" ? "tv" : q.params.type === "movie" ? "movie" : null;
  const data = await tmdb(`/trending/${q.params.type || "all"}/${q.query.window === "day" ? "day" : "week"}`, { page: q.query.page });
  return withLogos(data, (item) => fixed ?? (item.media_type === "tv" || item.media_type === "movie" ? item.media_type : null));
}));
app.get("/api/list/:type/:list", wrap((q) => {
  const t = type(q.params.type);
  const allowed = t === "tv" ? ["popular", "top_rated", "on_the_air", "airing_today"] : ["popular", "top_rated", "now_playing", "upcoming"];
  if (!allowed.includes(q.params.list)) throw Object.assign(new Error("bad list"), { status: 400 });
  if (t === "movie" && q.params.list === "upcoming") {
    // TMDB's own "upcoming" list includes titles that are already out, so list only films releasing after today.
    const tomorrow = new Date(Date.now() + 864e5).toISOString().slice(0, 10);
    return tmdb("/discover/movie", { page: q.query.page, sort_by: "popularity.desc", include_adult: false, "primary_release_date.gte": tomorrow, with_release_type: "2|3" });
  }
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
  return withLogos({ ...data, results: data.results.map((item) => ({ ...item, media_type: kind })) }, () => kind);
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
// Browse-by tiles: studios and franchises (movies and TV), and streaming services / networks (TV).
const BRANDS = {
  studios: { source: "company", items: [
    [2, "Walt Disney Pictures"], [3, "Pixar"], [420, "Marvel Studios"], [1, "Lucasfilm"], [25, "20th Century Studios"], [174, "Warner Bros."],
    [128064, "DC Studios"], [33, "Universal Pictures"], [4, "Paramount"], [34, "Sony Pictures"], [41077, "A24"], [10342, "Studio Ghibli"],
    [521, "DreamWorks Animation"], [1632, "Lionsgate"], [3172, "Blumhouse"], [923, "Legendary"],
  ] },
  networks: { source: "network", items: [
    [213, "Netflix"], [49, "HBO"], [2739, "Disney+"], [2552, "Apple TV+"], [1024, "Prime Video"], [453, "Hulu"], [4330, "Paramount+"],
    [3353, "Peacock"], [88, "FX"], [67, "Showtime"], [174, "AMC"], [1112, "Crunchyroll"],
  ] },
  franchises: { source: "collection", items: [
    [10, "Star Wars"], [1241, "Harry Potter"], [119, "The Lord of the Rings"], [9485, "Fast & Furious"], [645, "James Bond"], [10194, "Toy Story"],
    [328, "Jurassic Park"], [404609, "John Wick"], [87359, "Mission: Impossible"], [86311, "The Avengers"], [295, "Pirates of the Caribbean"],
    [2344, "The Matrix"], [86066, "Despicable Me"], [8650, "Transformers"], [8091, "Alien"], [84, "Indiana Jones"],
  ] },
};
const FRANCHISE_NAMES = ["Star Wars", "Harry Potter", "The Lord of the Rings", "The Hobbit", "Fast & Furious", "James Bond", "Toy Story", "Jurassic Park", "John Wick", "Mission: Impossible", "The Avengers", "Iron Man", "Thor", "Captain America", "Guardians of the Galaxy", "Spider-Man", "Batman", "The Dark Knight", "Superman", "X-Men", "Deadpool", "Pirates of the Caribbean", "The Matrix", "Despicable Me", "Minions", "Transformers", "Alien", "Predator", "Indiana Jones", "Rocky", "Creed", "Rambo", "Terminator", "Die Hard", "Lethal Weapon", "Back to the Future", "Ghostbusters", "Men in Black", "Planet of the Apes", "Star Trek", "The Hunger Games", "Twilight", "Divergent", "The Maze Runner", "Shrek", "Madagascar", "Ice Age", "Kung Fu Panda", "How to Train Your Dragon", "Cars", "Finding Nemo", "The Incredibles", "Monsters, Inc.", "Frozen", "Jason Bourne", "Taken", "The Expendables", "Saw", "Scream", "Halloween", "Friday the 13th", "A Nightmare on Elm Street", "The Conjuring", "Insidious", "Paranormal Activity", "Final Destination", "Resident Evil", "Underworld", "Mad Max", "Kill Bill", "The Godfather", "Ocean's", "The Hangover", "American Pie", "Austin Powers", "Scary Movie", "Meet the Parents", "Pitch Perfect", "Step Up", "Night at the Museum", "Jumanji", "Paddington", "Wonder Woman", "Aquaman", "Venom", "Ant-Man", "Doctor Strange", "Black Panther", "Hellboy", "Blade", "Kingsman", "Sherlock Holmes", "National Treasure", "The Mummy", "Jaws", "Evil Dead", "Dune", "Avatar", "Godzilla", "Kong", "Pacific Rim", "Ip Man", "Hotel Transylvania", "Sing", "Trolls", "Spy Kids", "Home Alone", "Rush Hour", "Bad Boys", "Beverly Hills Cop", "The Karate Kid", "Cloverfield", "A Quiet Place", "The Purge", "Bridget Jones", "Mamma Mia", "The Chronicles of Narnia", "Percy Jackson", "Fantastic Beasts", "Wreck-It Ralph", "Zootopia", "Tomb Raider", "The Pink Panther", "The Naked Gun", "Wallace & Gromit", "Top Gun", "Beetlejuice", "Gladiator", "Knives Out", "Mean Girls", "The Exorcist", "Poltergeist", "Child's Play", "The Texas Chainsaw Massacre", "Hostel", "Sicario", "The Equalizer", "Ready Player One", "Zombieland", "Legally Blonde", "Johnny English", "Mr. Bean", "The Smurfs", "Alvin and the Chipmunks", "Garfield", "Tarzan", "The Lion King", "Aladdin", "Cinderella", "Maleficent", "Beauty and the Beast", "The Jungle Book", "Pokémon", "Dragon Ball", "Naruto", "One Piece", "Studio Ghibli", "Barbie", "Ratatouille", "Inside Out", "Coco", "Encanto", "Moana", "The Croods", "Puss in Boots", "Ralph Breaks"];

// Franchises: TMDB has no "list collections" call, so a curated set of names is resolved to TMDB collections.
// Each gets the English title logo of its first film (TMDB collections themselves have no logo).
let franchiseCache = { t: 0, data: null, pending: null };
async function resolveFranchise(name) {
  try {
    const found = await tmdb("/search/collection", { query: name });
    const lower = name.toLowerCase();
    // Accept only a collection that is this franchise: "<name>", "<name> Collection" or "<name> (...)". Anything looser is dropped.
    const clean = (r) => (r.name || "").toLowerCase().replace(/\s+collection$/, "").replace(/\s*\(.*\)$/, "").trim();
    const hit = found.results?.find((r) => clean(r) === lower);
    if (!hit) return null;
    const detail = await tmdb(`/collection/${hit.id}`);
    const parts = (detail.parts ?? []).filter((p) => p.poster_path).sort((x, y) => String(x.release_date || "9").localeCompare(String(y.release_date || "9")));
    if (parts.length < 2) return null;
    let logo = null;
    for (const part of parts.slice(0, 2)) {
      const l = await logoPath("movie", part.id);
      if (l) { logo = l; break; }
    }
    return { id: hit.id, name: (detail.name || name).replace(/\s+Collection$/i, "").replace(/\s*\([^)]*\)\s*$/, "").trim(), logo, art: detail.backdrop_path ?? parts[0].backdrop_path ?? null, count: parts.length };
  } catch { return null; }
}
async function franchises() {
  if (franchiseCache.data && Date.now() - franchiseCache.t < 6 * 3600e3) return franchiseCache.data;
  if (franchiseCache.pending) return franchiseCache.pending;
  franchiseCache.pending = (async () => {
    const out = [];
    for (let i = 0; i < FRANCHISE_NAMES.length; i += 8) {
      out.push(...(await Promise.all(FRANCHISE_NAMES.slice(i, i + 8).map(resolveFranchise))));
    }
    const seen = new Set();
    const list = out.filter((f) => f && !seen.has(f.id) && seen.add(f.id)).sort((x, y) => x.name.localeCompare(y.name));
    franchiseCache = { t: Date.now(), data: list, pending: null };
    return list;
  })().catch((e) => { franchiseCache.pending = null; throw e; });
  return franchiseCache.pending;
}
app.get("/api/franchises", wrap(async () => ({ results: await franchises() })));
app.get("/api/brands/:group", wrap(async (q) => {
  if (q.params.group === "franchises") {
    const all = await franchises();
    const featured = FRANCHISE_NAMES.slice(0, 24).map((n) => all.find((f) => f.name.toLowerCase().startsWith(n.toLowerCase()))).filter(Boolean);
    return { results: featured.slice(0, 16) };
  }
  const group = BRANDS[q.params.group];
  if (!group) throw Object.assign(new Error("unknown group"), { status: 404 });
  const rows = await Promise.all(group.items.map(async ([id, name]) => {
    try {
      const d = await tmdb(`/${group.source}/${id}`);
      return { id, name, logo: d.logo_path ?? null, art: d.backdrop_path ?? d.poster_path ?? null };
    } catch { return { id, name, logo: null, art: null }; }
  }));
  return { results: rows };
}));
app.get("/api/brand/:group/:id", wrap(async (q) => {
  const group = BRANDS[q.params.group];
  if (!group) throw Object.assign(new Error("unknown brand"), { status: 404 });
  const entry = group.items.find(([id]) => String(id) === q.params.id) ?? (q.params.group === "franchises" && /^[1-9]\d*$/.test(q.params.id) ? [Number(q.params.id), ""] : null);
  if (!entry) throw Object.assign(new Error("unknown brand"), { status: 404 });
  const [id, label] = entry;
  const page = q.query.page;
  if (group.source === "collection") {
    const d = await tmdb(`/collection/${id}`);
    const parts = (d.parts ?? []).filter((p) => p.poster_path).sort((x, y) => String(x.release_date || "9").localeCompare(String(y.release_date || "9")));
    return { name: d.name || label, logo: null, art: d.backdrop_path ?? null, overview: d.overview ?? "", movies: parts, tv: [] };
  }
  const info = await tmdb(`/${group.source}/${id}`).catch(() => ({}));
  const filter = group.source === "company" ? { with_companies: id } : { with_networks: id };
  const [movies, tv] = await Promise.all([
    group.source === "company" ? tmdb("/discover/movie", { ...filter, page, sort_by: "popularity.desc", include_adult: false }) : { results: [] },
    tmdb("/discover/tv", { ...filter, page, sort_by: "popularity.desc", include_adult: false }),
  ]);
  return { name: info.name || label, logo: info.logo_path ?? null, art: null, overview: "", movies: movies.results, tv: tv.results };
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

// Title pages: serve the app shell with this title's own link-preview tags (title, blurb, backdrop).
// 1200x630 link-preview image: darkened backdrop with the title logo over it (plain backdrop if no logo).
const TMDB_IMG = "https://image.tmdb.org/t/p";
async function fetchImage(path, size) {
  const r = await fetch(`${TMDB_IMG}/${size}${path}`);
  if (!r.ok) throw new Error(`image ${r.status}`);
  return Buffer.from(await r.arrayBuffer());
}
app.get("/api/share-image/:kind/:id", async (req, res) => {
  try {
    const { default: sharp } = await import("sharp");
    if (!/^[1-9]\d*$/.test(req.params.id)) throw Object.assign(new Error("bad id"), { status: 400 });
    const kind = type(req.params.kind);
    const d = await tmdb(`/${kind}/${req.params.id}`);
    const base = d.backdrop_path || d.poster_path;
    if (!base) throw Object.assign(new Error("no artwork"), { status: 404 });
    const logo = await logoPath(kind, req.params.id);
    const layers = [{ input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset=".35" stop-color="#08080b" stop-opacity="0"/><stop offset="1" stop-color="#08080b" stop-opacity=".92"/></linearGradient></defs><rect width="1200" height="630" fill="url(#g)"/></svg>`) }];
    // Brand lockup (mark + wordmark), bottom right, over the bottom shade.
    const mark = await sharp(MARK_SVG).resize({ height: 40 }).png().toBuffer();
    const markWidth = (await sharp(mark).metadata()).width || 66;
    const word = await sharp(WORDMARK_PNG).resize({ height: 36 }).png().toBuffer();
    const wordWidth = (await sharp(word).metadata()).width || 120;
    const rightEdge = 1200 - 40;
    layers.push({ input: word, left: rightEdge - wordWidth, top: 630 - 44 - 36 });
    layers.push({ input: mark, left: rightEdge - wordWidth - 16 - markWidth, top: 630 - 44 - 36 / 2 - 20 });
    if (logo) {
      const mark = await sharp(await fetchImage(logo, "w500")).resize({ width: 520, height: 190, fit: "inside" }).png().toBuffer();
      const { height } = await sharp(mark).metadata();
      layers.push({ input: mark, left: 56, top: 630 - 56 - (height || 190) });
    }
    const out = await sharp(await fetchImage(base, "w1280")).resize(1200, 630, { fit: "cover", position: "attention" }).composite(layers).jpeg({ quality: 82, mozjpeg: true }).toBuffer();
    res.set("Cache-Control", "public, s-maxage=86400, stale-while-revalidate=604800").type("jpeg").send(out);
  } catch (error) {
    res.status(error.status || 502).type("text/plain").send("Preview image unavailable");
  }
});
const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
app.get(["/api/share/:kind/:id", "/title/:kind/:id"], async (req, res) => {
  const origin = process.env.INDEX_ORIGIN || `${req.get("x-forwarded-proto") || req.protocol}://${req.get("host")}`;
  let html;
  try {
    const shell = await fetch(`${origin}/index.html`);
    if (!shell.ok) throw new Error(`shell ${shell.status}`);
    html = await shell.text();
  } catch (error) {
    return res.status(502).type("text/plain").send(`Keyframe is temporarily unavailable (${error.message}).`);
  }
  try {
    const kind = type(req.params.kind);
    if (!/^[1-9]\d*$/.test(req.params.id)) throw new Error("bad id");
    const d = await tmdb(`/${kind}/${req.params.id}`);
    const name = d.title || d.name;
    const year = (d.release_date || d.first_air_date || "").slice(0, 4);
    const heading = `${name}${year ? ` (${year})` : ""} - Keyframe`;
    const full = d.overview || "Watch on Keyframe.";
    const blurb = full.length <= 200 ? full : `${full.slice(0, 200).replace(/\s+\S*$/, "")}…`;
    const art = d.backdrop_path || d.poster_path;
    const tags = [
      `<title>${esc(heading)}</title>`,
      `<meta name="description" content="${esc(blurb)}" />`,
      `<meta property="og:site_name" content="Keyframe" />`,
      `<meta property="og:type" content="${kind === "tv" ? "video.tv_show" : "video.movie"}" />`,
      `<meta property="og:title" content="${esc(`Watch ${name} on Keyframe`)}" />`,
      `<meta property="og:description" content="${esc("Watch it on Keyframe with no ads or popups. Save it to your list and pick up where you left off.")}" />`,
      `<meta property="og:url" content="${esc(`${origin}/title/${kind}/${req.params.id}`)}" />`,
      art ? `<meta property="og:image" content="${esc(`${origin}/api/share-image/${kind}/${req.params.id}`)}" />\n    <meta property="og:image:width" content="1200" />\n    <meta property="og:image:height" content="630" />` : "",
      `<meta name="twitter:card" content="${art ? "summary_large_image" : "summary"}" />`,
    ].join("\n    ");
    html = html.replace(/<title>[\s\S]*?<\/title>/, "").replace(/<meta name="description"[^>]*>/, "").replace("</head>", `    ${tags}\n  </head>`);
  } catch { /* fall back to the plain shell: the page still works, it just shares generically */ }
  res.set("Cache-Control", "public, s-maxage=600, stale-while-revalidate=86400").type("html").send(html);
});

export default app;
