import { useState } from "react";

export default function ShareTitle({ path, title, iconOnly = false }: { path: string; title: string; iconOnly?: boolean }) {
  const [copied, setCopied] = useState(false);
  const [showLink, setShowLink] = useState(false);
  const url = new URL(path, window.location.origin).href;

  async function share() {
    try {
      if (navigator.share) {
        await navigator.share({ title, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      setShowLink(true);
    }
  }

  return <div className="share-title">
    {iconOnly
      ? <button type="button" className={`icon-round${copied ? " is-done" : ""}`} onClick={share} aria-label={copied ? "Link copied" : "Share"} title={copied ? "Link copied" : "Share"}>
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
            {copied ? <path d="m5 12 5 5 9-10" /> : <><circle cx="18" cy="5" r="3" /><circle cx="6" cy="12" r="3" /><circle cx="18" cy="19" r="3" /><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4" /></>}
          </svg>
        </button>
      : <button className={`btn ghost${copied ? " is-done" : ""}`} onClick={share} aria-label={copied ? "Link copied" : "Share"}>
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
            {copied ? <path d="m5 12 5 5 9-10" /> : <><circle cx="18" cy="5" r="3" /><circle cx="6" cy="12" r="3" /><circle cx="18" cy="19" r="3" /><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4" /></>}
          </svg>
          <span className="btn-label">{copied ? "Link copied" : "Share"}</span>
        </button>}
    {showLink && <input aria-label="Title link" value={url} readOnly onFocus={(event) => event.target.select()} />}
  </div>;
}
