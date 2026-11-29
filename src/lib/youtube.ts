const ORIGIN = "https://www.youtube-nocookie.com";

/** Captions are never wanted on Keyframe embeds: ask for them off up front (cc_load_policy=0) and send no caption-language hint. */
export function youtubeEmbed(videoId: string, options?: Record<string, string>) {
  const query = new URLSearchParams({ cc_load_policy: "0", ...options });
  return `${ORIGIN}/embed/${encodeURIComponent(videoId)}?${query}`;
}

/**
 * Keep telling a YouTube embed (loaded with enablejsapi=1) to leave captions off while it starts up.
 * YouTube can turn captions on by itself from the viewer's own YouTube settings, so the commands are
 * repeated every 400ms for a few seconds rather than sent once. Returns a function that stops them.
 */
export function keepCaptionsOff(frame: HTMLIFrameElement, seconds = 12) {
  const commands = [
    { event: "command", func: "unloadModule", args: ["captions"] },
    { event: "command", func: "unloadModule", args: ["cc"] },
    { event: "command", func: "setOption", args: ["captions", "track", {}] },
  ].map((command) => JSON.stringify(command));
  const send = () => { for (const command of commands) frame.contentWindow?.postMessage(command, ORIGIN); };
  send();
  const timer = window.setInterval(send, 400);
  const stop = window.setTimeout(() => window.clearInterval(timer), seconds * 1000);
  return () => { window.clearInterval(timer); window.clearTimeout(stop); };
}
