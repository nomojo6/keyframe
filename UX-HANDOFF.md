# KeyFrame UX audit handoff

The requested deliverable is at least 250 distinct, evidenced observations about FrameXTV and KeyFrame, including strengths and weaknesses, followed by improvements to KeyFrame. This checkpoint is in progress. It does not meet the requested count.

## Project context

- KeyFrame uses Vite, React, TypeScript, Express on Vercel, TMDB metadata and frameXTV playback.
- Keep KeyFrame's red-and-black identity, original-color artwork, red poster aura and black play button with a red triangle.
- Hero previews use a configured direct trailer when available, then the YouTube IFrame API, then artwork. YouTube may still show its own interface. Retain the full-title playback path when improving previews.
- The public FrameXTV frontend bundles are evidence for static behavior. Confirm important interactions in a browser before claiming runtime verification. No third-party bundles are included in GitHub.

## Changes in this checkpoint

- Home and title heroes can show English or language-neutral TMDB logo artwork. The visible title remains text until the logo loads, and the accessible heading stays text.
- Home and title pages have a Share action with system sharing, clipboard and selectable-link fallbacks.
- Featured title rotation defers while a user hovers or focuses the hero. Previous and next controls supplement the direct title selectors. Empty ratings are hidden and a trending failure leaves other Home rows available.
- Episode selection exposes pressed state and loading, unavailable and empty states.
- The 404 page offers a route home.
- The update still needs build and browser verification at this checkpoint.

## Evidence and outstanding work

See [UX audit](UX-AUDIT.md) for the tracked observations. The first pass is based on public frontend bundles and earlier screenshot and browser observations. Add runtime checks and more distinct findings before claiming the 250-item target. Triage improvements by the user journey, with priority on hero playback, finding a title, turning a title into a next watch, and resuming an episode. Implement and individually verify the accepted items in follow-up commits.
