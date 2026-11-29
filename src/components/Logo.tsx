// Keyframe mark: a bar and a left-pointing play triangle (skip-back glyph).
export function Mark({ size = 24 }: { size?: number }) {
  return (
    <svg viewBox="0 0 264 264" width={size} height={size} aria-hidden="true" focusable="false">
      <rect x="0" y="0" width="79" height="264" fill="currentColor" />
      <polygon points="79,132 264,0 264,264" fill="currentColor" />
    </svg>
  );
}

export default function Logo({ tile = false }: { tile?: boolean }) {
  return (
    <span className="brand-lockup">
      {tile ? <span className="logo-tile"><Mark size={22} /></span> : <Mark size={24} />}
      <span className="wordmark">Keyframe</span>
    </span>
  );
}

export const TAGLINE_WORDS = ["Rewind.", "Pause.", "Play.", "Repeat."] as const;

export function Tagline() {
  return (
    <p className="tagline">
      {TAGLINE_WORDS.map((word, index) => (
        <span key={word} className={index === TAGLINE_WORDS.length - 1 ? "tagline-accent" : undefined}>{word} </span>
      ))}
    </p>
  );
}
