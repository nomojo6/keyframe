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
Set `PLAYBACK_PROVIDER=framextv` to enable full-title playback through frameXTV.
Movies use `/embed/{tmdbId}` and TV episodes use `/embed/{tmdbId}/{season}/{episode}`
on `https://framextv.cc`. Keyframe requests autoplay with sound. Browsers may
require a user gesture before starting playback with sound.

The operator confirmed they obtained all permissions and licenses required to use
the frameXTV integration and its content in this project.

With `PLAYBACK_PROVIDER` unset, Keyframe uses `LICENSED_PLAYER_URL_TEMPLATE`
when configured and falls back to available trailers.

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
