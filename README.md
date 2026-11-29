# Keyframe: Decrypted Stream Discovery Platform

Discover movies and TV (metadata from TMDB), keep a watchlist and history, and play
**approved, openly available sources** through a configurable player slot.

## Run locally
```bash
cp .env.example .env   # set TMDB_API_KEY
npm ci
npm run dev            # web on :5173, API on :3001
```

## Playback
The player shows trailers by default. To play full titles, set `LICENSED_PLAYER_URL_TEMPLATE`
(e.g. `https://cdn.example.com/play/{type}/{id}`) to a source you have the rights to stream.

## Deploy
Vercel: `api/index.js` serves the Express API as a function; `vercel.json` routes `/api/*` to it.
Set `TMDB_API_KEY` as a Sensitive environment variable.
