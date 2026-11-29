import { useState } from "react";

export default function ShareTitle({ path, title }: { path: string; title: string }) {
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
    <button className="btn ghost" onClick={share}>{copied ? "Link copied" : "Share"}</button>
    {showLink && <input aria-label="Title link" value={url} readOnly onFocus={(event) => event.target.select()} />}
  </div>;
}
