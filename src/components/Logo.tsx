// Keyframe mark: a solid block with a bold red X. The block follows the text colour; the X is always brand red.
export function Mark({ size = 24 }: { size?: number }) {
  return (
    <svg viewBox="0 0 345 210" width={Math.round(size * 345 / 210)} height={size} aria-hidden="true" focusable="false">
      <path d="M9,3H184V207H9Q0,207 0,198V12Q0,3 9,3Z" fill="currentColor" />
      <rect x="176" y="62" width="50" height="86" fill="currentColor" />
      <g fill="#fc1c04" stroke="#fc1c04" strokeWidth="6" strokeLinejoin="round">
        <polygon points="125,6 184,6 337,204 278,204" />
        <polygon points="278,6 337,6 184,204 125,204" />
      </g>
    </svg>
  );
}

export default function Logo({ tile = false }: { tile?: boolean }) {
  return (
    <span className="brand-lockup">
      {tile ? <span className="logo-tile"><Mark size={26} /></span> : <Mark size={24} />}
      <span className="wordmark"><img src="/keyframe-wordmark.png" alt="Keyframe" width="100" height="22" /></span>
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
