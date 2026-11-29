# Keyframe: Decrypted Stream Discovery Platform

Discover movies and TV (metadata from TMDB), keep a watchlist and history, and play
**approved, openly available sources** through a configurable player slot.

## Run locally
```bash
cp .env.example .env   # set TMDB_API_KEY
npm ci
node --env-file=.env --run dev   # web on :5173, API on :3001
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
Import `nomojo6/keyframe` in Vercel, with the repository root as the project root.
Use Node.js 24.x. The build installs dependencies from the lockfile and publishes
Vite's `dist` output. Vercel routes `/api/*` to the Express function.

Set these project environment variables for each environment where you want playback:

| Variable | Value |
| --- | --- |
| `TMDB_API_KEY` | TMDB credential, stored as a Sensitive variable |
| `PLAYBACK_PROVIDER` | `framextv` |

Deploy or redeploy after saving the variables. Check `/api/config` for
`hasKey: true` and `hasPlayer: true`, then open a movie and switch episodes on a TV title to verify playback.
