const ORIGIN = "https://www.youtube-nocookie.com";

/** Captions are never wanted on Keyframe embeds: ask for them off up front (cc_load_policy=0) and send no caption-language hint. */
export function youtubeEmbed(videoId: string, options?: Record<string, string>) {
  const query = new URLSearchParams({ cc_load_policy: "0", ...options });
  return `${ORIGIN}/embed/${encodeURIComponent(videoId)}?${query}`;
}

interface CaptionControls { unloadModule?: (module: string) => void }

/** Turn captions off through the player's own API. Safe to call any time; it never throws. */
export function silenceCaptions(player: CaptionControls) {
  for (const module of ["captions", "cc"]) {
    try { player.unloadModule?.(module); } catch { /* the player may not be ready for it yet */ }
  }
}

/**
 * YouTube can switch captions on by itself from the viewer's own YouTube settings, so ask for them off
 * a few times as the player starts up (only after it reports ready, and only through its API).
 * Returns a function that stops the retries.
 */
export function keepCaptionsOff(player: CaptionControls, attempts = 8) {
  silenceCaptions(player);
  let count = 0;
  const timer = window.setInterval(() => {
    silenceCaptions(player);
    if (++count >= attempts) window.clearInterval(timer);
  }, 700);
  return () => window.clearInterval(timer);
}
