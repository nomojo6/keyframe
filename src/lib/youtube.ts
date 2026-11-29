/** Leave cc_load_policy unset so captions are never forced on by KeyFrame. */
export function youtubeEmbed(videoId: string, options?: Record<string, string>) {
  const query = new URLSearchParams({ cc_lang_pref: "en", ...options });
  return `https://www.youtube-nocookie.com/embed/${encodeURIComponent(videoId)}?${query}`;
}
