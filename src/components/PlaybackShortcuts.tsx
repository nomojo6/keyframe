import { useEffect, useRef } from "react";

export default function PlaybackShortcuts({ theatre, onTheatre, onFullscreen, onPrevious, onNext }: {
  theatre: boolean; onTheatre: () => void; onFullscreen: () => void;
  onPrevious?: () => void; onNext?: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    function handleKey(event: KeyboardEvent) {
      if (event.defaultPrevented || event.repeat || event.altKey || event.ctrlKey || event.metaKey) return;
      const target = event.target;
      if (target instanceof HTMLElement && (target.isContentEditable || target.closest("input, select, textarea, [role=textbox]"))) return;
      if (document.querySelector("dialog[open]")) return;
      const actions: Record<string, (() => void) | undefined> = {
        "?": () => dialog.current?.showModal(), t: onTheatre, f: onFullscreen, p: onPrevious, n: onNext,
      };
      const action = actions[event.key.toLowerCase()];
      if (!action) return;
      event.preventDefault();
      action();
    }
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [onTheatre, onFullscreen, onPrevious, onNext]);

  const shortcuts = [
    ["T", "Toggle theatre mode"], ["F", "Toggle fullscreen"],
    ...(onPrevious ? [["P", "Previous episode"]] : []),
    ...(onNext ? [["N", "Next episode"]] : []),
    ["?", "Show keyboard shortcuts"],
  ];

  return <div className="player-toolbar title-actions" aria-label="Player display controls" role="group">
    <button className="btn ghost theatre-button" aria-keyshortcuts="T" aria-pressed={theatre} onClick={onTheatre}>Theatre mode</button>
    <button className="btn ghost" aria-keyshortcuts="F" onClick={onFullscreen}>Fullscreen</button>
    <button className="btn ghost" aria-haspopup="dialog" aria-keyshortcuts="Shift+/" onClick={() => dialog.current?.showModal()}>Keyboard shortcuts</button>
    <dialog ref={dialog} className="confirm-dialog" aria-labelledby="playback-shortcut-title">
      <h2 id="playback-shortcut-title">Keyboard shortcuts</h2>
      <p>Shortcuts work when focus is on the Keyframe page.</p>
      <dl className="shortcut-list">{shortcuts.map(([key, label]) => <div key={key}><dt><kbd>{key}</kbd></dt><dd>{label}</dd></div>)}</dl>
      <button className="btn ghost" autoFocus onClick={() => dialog.current?.close()}>Close shortcuts</button>
    </dialog>
  </div>;
}
