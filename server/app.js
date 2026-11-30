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
    [521, "DreamWorks Animation"], [1632, "Lionsgate"], [3172, "Blumhouse"], [923, "Legendary"], [10339, "WWE"],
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
// Everything tied to a brand: companies (studios), networks, keywords and, for franchises, the collection itself.
// A brand can combine several sources (WWE is several companies plus keywords), so results are merged and de-duplicated.
// Franchises that belong to one universe show each other's films (collection ids).
const BRAND_EXTRA = {
  "franchises/1575": { collections: [553717] },    // Rocky + Creed
  "franchises/553717": { collections: [1575] },
  "franchises/119": { collections: [121938] },     // The Lord of the Rings + The Hobbit
  "franchises/121938": { collections: [119] },
  "franchises/1241": { collections: [435259] },    // Harry Potter + Fantastic Beasts
  "franchises/435259": { collections: [1241] },
  "studios/420": { kw: ["marvel cinematic universe (mcu)"] },
  "studios/1": { kw: ["star wars"] },
  "studios/10339": { companies: [13651, 184731], kw: ["wwe", "world wrestling entertainment (wwe)", "wwe ple", "wwe ppv"] },
};
async function keywordIds(names) {
  const ids = [];
  for (const name of names) {
    try {
      const found = await tmdb("/search/keyword", { query: name.replace(/\s*\(.*\)$/, "") });
      const hit = found.results?.find((r) => r.name.toLowerCase() === name.toLowerCase());
      if (hit) ids.push(hit.id);
    } catch { /* a missing keyword only narrows the results */ }
  }
  return ids;
}
// Related companies: studios are split into many sub-companies (Walt Disney Pictures / Animation / Television ...).
// Companies whose name starts with the brand's base name are merged in, minus obvious non-content ones (music, games, parks).
const NOISE = /\b(music|records?|recordings?|publishing|publishers?|games?|gaming|interactive|theme parks?|resorts?|cruise|stores?|consumer|toys?|merchandis\w*|radio|magazine|bank|telecom|mobile|wireless|energy|foods?)\b/i;
const COMPANY_NAMES = {
  "studios/2": ["Walt Disney", "Disney"], "studios/3": ["Pixar"], "studios/420": ["Marvel"], "studios/1": ["Lucasfilm"], "studios/25": ["20th Century", "Twentieth Century"],
  "studios/174": ["Warner Bros"], "studios/128064": ["DC Studios", "DC Entertainment", "DC Films"], "studios/33": ["Universal Pictures", "Universal Television", "Universal Animation", "Universal Studios"],
  "studios/4": ["Paramount"], "studios/34": ["Sony Pictures", "Columbia Pictures", "Columbia TriStar"], "studios/41077": ["A24"], "studios/10342": ["Studio Ghibli"],
  "studios/521": ["DreamWorks"], "studios/1632": ["Lionsgate"], "studios/3172": ["Blumhouse"], "studios/923": ["Legendary"], "studios/10339": ["WWE"],
  "networks/213": ["Netflix"], "networks/49": ["HBO", "Home Box Office"], "networks/2739": ["Disney+", "Disney Plus"], "networks/2552": ["Apple Studios", "Apple Original", "Apple TV"],
  "networks/1024": ["Amazon Studios", "Amazon MGM", "Prime Video"], "networks/453": ["Hulu"], "networks/4330": ["Paramount+", "Paramount Plus"], "networks/3353": ["Peacock"],
  "networks/88": ["FX Networks", "FX Productions", "FX"], "networks/67": ["Showtime"], "networks/174": ["AMC Networks", "AMC Studios", "AMC"], "networks/1112": ["Crunchyroll"],
};
const companyIdCache = new Map();
async function relatedCompanies(key, ownId) {
  if (companyIdCache.has(key)) return companyIdCache.get(key);
  const ids = new Set();
  for (const base of COMPANY_NAMES[key] ?? []) {
    const lower = base.toLowerCase();
    for (const page of [1, 2]) {
      const found = await tmdb("/search/company", { query: base, page }).catch(() => ({ results: [] }));
      for (const c of found.results ?? []) {
        const name = String(c.name || "");
        if (name.toLowerCase().startsWith(lower) && !NOISE.test(name)) ids.add(c.id);
      }
      if ((found.total_pages ?? 1) <= page) break;
    }
  }
  if (ownId && !ids.has(ownId)) ids.add(ownId);
  const list = [...ids].slice(0, 40);
  companyIdCache.set(key, list);
  return list;
}
async function brandContext(groupName, rawId) {
  const group = BRANDS[groupName];
  if (!group) throw Object.assign(new Error("unknown brand"), { status: 404 });
  const entry = group.items.find(([id]) => String(id) === rawId) ?? (groupName === "franchises" && /^[1-9]\d*$/.test(rawId) ? [Number(rawId), ""] : null);
  if (!entry) throw Object.assign(new Error("unknown brand"), { status: 404 });
  const [id, label] = entry;
  const extra = BRAND_EXTRA[`${groupName}/${id}`] ?? {};
  const ctx = { group: groupName, id, label, companies: [], networks: [], keywords: [], parts: [], name: label, logo: null, art: null, overview: "" };
  const kwNames = [...(extra.kw ?? [])];
  if (group.source === "company") ctx.companies = [...new Set([...(await relatedCompanies(`${groupName}/${id}`, id)), ...(extra.companies ?? [])])];
  if (group.source === "network") {
    ctx.networks = [id];
    ctx.companies = await relatedCompanies(`${groupName}/${id}`, 0);   // films and specials the service funds live under its production companies
  }
  if (group.source === "collection") {
    const d = await tmdb(`/collection/${id}`);
    ctx.parts = (d.parts ?? []).filter((p) => p.poster_path).map((p) => ({ ...p, media_type: "movie" }));
    ctx.name = (d.name || label).replace(/\s+Collection$/i, "").replace(/\s*\([^)]*\)\s*$/, "").trim();
    ctx.art = d.backdrop_path ?? null;
    ctx.overview = d.overview ?? "";
    // A name-based keyword is only trusted when the name is distinctive (two or more words); "Creed" or "Alien" alone match unrelated titles.
    if (ctx.name.replace(/^the\s+/i, "").trim().split(/\s+/).length >= 2) kwNames.push(ctx.name.toLowerCase());
    for (const linked of extra.collections ?? []) {
      const l = await tmdb(`/collection/${linked}`).catch(() => null);
      for (const p of l?.parts ?? []) if (p.poster_path && !ctx.parts.some((x) => x.id === p.id)) ctx.parts.push({ ...p, media_type: "movie" });
    }
  } else {
    const info = await tmdb(`/${group.source}/${id}`).catch(() => ({}));
    ctx.name = label || info.name; ctx.logo = info.logo_path ?? null;
  }
  ctx.keywords = await keywordIds(kwNames);
  return ctx;
}
const GENRE_OF = { animation: 16, documentaries: 99 };
async function brandTitles(ctx, { cat, sort, page }) {
  let kinds = cat === "movies" || cat === "shorts" ? ["movie"] : cat === "shows" ? ["tv"] : ["movie", "tv"];
  const sources = [];
  if (ctx.companies.length) sources.push({ with_companies: ctx.companies.join("|") });
  if (ctx.networks.length) sources.push({ with_networks: ctx.networks.join("|") });
  if (ctx.keywords.length) sources.push({ with_keywords: ctx.keywords.join("|") });
  const sortBy = (kind) => sort === "newest" ? (kind === "tv" ? "first_air_date.desc" : "primary_release_date.desc") : sort === "rated" ? "vote_average.desc" : "popularity.desc";
  const calls = [];
  for (const kind of kinds) for (const src of sources.filter((x) => kind === "tv" || !x.with_networks)) {
    const params = { ...src, page, sort_by: sortBy(kind), include_adult: false };
    if (GENRE_OF[cat]) params.with_genres = GENRE_OF[cat];
    if (cat === "shorts") params["with_runtime.lte"] = 40;
    if (sort === "rated") params["vote_count.gte"] = 25;
    if (sort === "newest" && kind === "tv") params["first_air_date.lte"] = new Date().toISOString().slice(0, 10);
    if (sort === "newest" && kind === "movie") params["primary_release_date.lte"] = new Date().toISOString().slice(0, 10);
    calls.push(tmdb(`/discover/${kind}`, params).then((d) => ({ kind, d })).catch(() => ({ kind, d: { results: [], total_pages: 0 } })));
  }
  const got = await Promise.all(calls);
  const seen = new Set();
  let results = [];
  // A franchise's own films come first on page 1 (in release order), then everything else tied to it.
  if (page === 1 && ctx.parts.length && kinds.includes("movie") && cat !== "shorts" && cat !== "shows") {
    const parts = ctx.parts.filter((p) => !GENRE_OF[cat] || (p.genre_ids ?? []).includes(GENRE_OF[cat]))
      .sort((x, y) => String(x.release_date || "9").localeCompare(String(y.release_date || "9")));
    for (const p of parts) { seen.add(`movie${p.id}`); results.push(p); }
  }
  const rest = [];
  for (const { kind, d } of got) for (const item of d.results ?? []) {
    const key = `${kind}${item.id}`;
    if (seen.has(key) || !item.poster_path) continue;
    seen.add(key); rest.push({ ...item, media_type: kind });
  }
  const dateOf = (x) => x.release_date || x.first_air_date || "";
  rest.sort((x, y) => sort === "newest" ? dateOf(y).localeCompare(dateOf(x)) : sort === "rated" ? (y.vote_average || 0) - (x.vote_average || 0) : (y.popularity || 0) - (x.popularity || 0));
  results = results.concat(rest);
  const totalPages = Math.min(500, Math.max(0, ...got.map((g) => g.d.total_pages ?? 0)));
  return { results, page, total_pages: totalPages, has_more: page < totalPages };
}
app.get("/api/brand/:group/:id", wrap(async (q) => {
  const ctx = await brandContext(q.params.group, q.params.id);
  return { name: ctx.name, logo: ctx.logo, art: ctx.art, overview: ctx.overview, franchise: ctx.group === "franchises", networkOnly: ctx.group === "networks" };
}));
app.get("/api/brand/:group/:id/titles", wrap(async (q) => {
  const ctx = await brandContext(q.params.group, q.params.id);
  const cat = ["all", "movies", "shows", "animation", "documentaries", "shorts"].includes(String(q.query.cat)) ? String(q.query.cat) : "all";
  const sort = ["popular", "newest", "rated"].includes(String(q.query.sort)) ? String(q.query.sort) : "popular";
  const page = Math.min(500, Math.max(1, Number.parseInt(String(q.query.page), 10) || 1));
  return brandTitles(ctx, { cat, sort, page });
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
