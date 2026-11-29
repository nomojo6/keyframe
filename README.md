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
Keyframe embeds frameXTV using the TMDB ID for films and the TMDB ID, season number,
and episode number for TV episodes. Playback starts muted when autoplay is available.
Title pages also link to the YouTube trailer when one is available.

For background previews, set `HERO_TRAILER_URLS` on Vercel to a JSON object
mapping title IDs to direct video URLs, for example
`{"movie/550":"https://media.example.com/trailers/550.mp4","tv/171802":"https://media.example.com/trailers/171802.mp4"}`.
Use licensed HTTPS video files without subtitles or graphics burned into the footage.
Titles without a configured file use an available YouTube trailer or their artwork. The movie and episode player
continues to use frameXTV.

The project owner confirmed that the frameXTV content used in Keyframe is licensed and
approved and that they obtained the permissions required for this integration.

To use another licensed player, set `LICENSED_PLAYER_URL_TEMPLATE`. The API supports
`{type}`, `{id}`, `{season}`, and `{episode}` placeholders.

## Deploy
Vercel: `api/index.js` serves the Express API as a function; `vercel.json` routes `/api/*` to it.
Set `TMDB_API_KEY` as a Sensitive environment variable.
