# KeyFrame UX audit handoff

The requested deliverable is at least 250 distinct, evidenced observations about FrameXTV and KeyFrame, including strengths and weaknesses, followed by improvements to KeyFrame. The audit now contains exactly 250 numbered observations. Many implementation and runtime-verification items remain open.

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
- Poster failures get text fallbacks. Rail arrows are scoped by rail name and appear only where more content exists.
- Full search has its own query field, media filters, sorting of loaded results, loading skeletons, examples, retry and empty states.
- Library has watchlist categories, independent clear confirmations and browse exits. Movie and TV browsing show loaded counts and support oldest-first.
- The player shows the current episode and previous/next controls within the selected season. Episode listings label future air dates.
- Trailer sound can be enabled explicitly. Background previews are paused when the tab is hidden. Preview autoplay is initially disabled for reduced-motion and data-saving users.
- Added a retry action for playback URL request failures. Provider-internal errors still depend on the embedded player.
- Vercel preview for commit `44df5dc`: https://keyframe-mzkf8vnku-nomojo6s-projects.vercel.app/. Browser checks covered a visible TMDB logo for The Wire, switching to the S1E2 frameXTV embed, 18 Blade Runner search results and preservation of history after cancelling Clear history.

## Evidence and outstanding work

See [UX audit](UX-AUDIT.md) for the tracked observations. The first pass is based on public frontend bundles and earlier screenshot and browser observations. Add runtime checks before treating all 250 static observations as verified live behavior. Triage improvements by the user journey, with priority on hero playback, finding a title, turning a title into a next watch, and resuming an episode. Implement and individually verify the accepted items in follow-up commits.

## Latest verified preview

The code at `5d73b2a` built successfully on Vercel at https://keyframe-noactczs2-nomojo6s-projects.vercel.app/. On Fight Club, the live YouTube hero video started muted. Clicking Trailer sound changed both the button's pressed state and the video element's muted state. The preceding preview verified title logo rendering, next-episode embed selection, search results, and history-clear cancellation. Full-title video decoding and timestamp telemetry were outside these smoke tests.

## Discovery batch

Vercel preview: https://keyframe-o372p6yhr-nomojo6s-projects.vercel.app/. The build passed. Browser checks opened the Home Now Playing rail's matching collection, ran a scoped movie search for Blade Runner, confirmed TV-only results on the TV-scoped link, and opened the Crime genre filter from TV. Catalogue and Home rows have retry controls. Failure handling was reviewed in code and was not induced during the live smoke test.

## Playback and progress batch

Vercel preview: https://keyframe-fajmonifl-nomojo6s-projects.vercel.app/. The build passed. Live browser verification confirmed that Fight Club played near the requested 1:32 offset, restart requested 0:00, History recorded a live 1:35 position, and reopening History passed that saved timestamp to frameXTV. The Wire kept separate S1E1 and S1E2 entries, and Next episode did not inherit the prior episode's offset. Progress uses messages from the actual frameXTV iframe and is scoped to that origin and window. Other player providers keep episode-level History unless they supply a supported telemetry integration. Completion is inferred from reaching 98% and was not exercised end-to-end in the browser.

## Up Next batch

Vercel preview: https://keyframe-icece0kd3-nomojo6s-projects.vercel.app/. Vercel build passed. Live browser testing played the last seconds of The Wire S1E2 and checked that Up Next identified S1E3. Cancel dismissed the prompt, enabling autoplay advanced to S1E3 after ten seconds, and Play now advanced with autoplay off. Manual navigation crossed from S1E13 to S2E1 and back. Autoplay is off by default and saved in the browser, and its countdown pauses while the page is hidden. Completion uses the last second of valid frameXTV time telemetry as a signal. Other providers retain manual episode navigation. Unreleased-episode gating and hidden-tab countdown behavior were reviewed in code.

## Title details batch

Vercel preview: https://keyframe-5ou2s91rh-nomojo6s-projects.vercel.app/. The Vercel build passed. Browser tests verified the Fight Club trailer dialog, focus on Close trailer, background preview suppression and scroll lock, Escape dismissal and focus restoration. A live frameXTV session produced a Resume link from the title hero, and a nonexistent movie offered Search catalogue. Keyboard tests showed the Blade Runner 2099 synopsis expand to its full height and collapse again. Trailer-host playback and a transient upstream API failure were not induced during this test.

## Ratings and reviews

Vercel preview: https://keyframe-cwyvgw01z-nomojo6s-projects.vercel.app/. Clickable TMDB scores lead to title reviews with the score source, vote count, review excerpts and a direct IMDb reviews link when TMDB supplies a valid ID. Verified Fight Club from the title hero and The Wire from a search poster. The Vercel build passed. Multi-page review navigation was not exercised because the checked title had only one results page.

## Multi-batch continuation

Latest preview: https://keyframe-mlkpapo3l-nomojo6s-projects.vercel.app/. Vercel build passed. Changes are in separate commits on the audit branch, with runtime checks split across this preview and https://keyframe-5l3rlugik-nomojo6s-projects.vercel.app/.

- Discovery and search: Recent query removal, arrow-key quick search, catalogue Grid/List, and numbered, shareable search pages. Browser verification covered arrow focus, URL page 2 and result-layout switching.
- History and navigation: Hide from Continue Watching preserves History. History separates In progress and Completed. The footer links to the library and catalogue. The route boundary has retry, reload, and Home actions. Browser verification covered hiding and preserving a real The Wire history entry. Cross-tab state and intentional route errors were not exercised.
- Player and title: Theatre mode, keyboard guide, release notices and a season-aware episode dialog. Browser verification covered toggling theatre, opening and dismissing the guide, blocking a future film, and switching from The Wire S1E1 to S2E1 only after explicitly selecting it. Browser fullscreen was not exercised.
- Artwork and loading: Poster placeholders and fades, responsive art, next-hero prefetch, and content-shaped loading skeletons on Home, browse, search, titles, player, people, reviews and trailers. Home placeholder-to-content replacement was observed. Reduced motion disables shimmer.
- Discovery hubs: Trailers uses public YouTube trailers and a dedicated, user-controlled player. Anime uses TMDB's Japanese-language Animation catalogue with format, year and seasonal quarter filters. Browser verification covered changing trailer candidates and finding a film in Winter 2024.
- Hero and captions: YouTube stays fully transparent until seven seconds of actual playback, and returns to artwork on pause or buffering. Fight Club's reveal was measured at 7.29 seconds, with the artwork visible first. YouTube embeds leave forced captions unset. KeyFrame also requests subtitle deselection once at the start of frameXTV playback. Test examples showed no active text tracks. Account-level YouTube preferences and captions baked into footage remain outside KeyFrame's control.

The 250-item audit still contains pending and provider-dependent entries. Keep subsequent fixes in separate commits and continue verifying each public behavior in a preview.

The most recent code preview is https://keyframe-6ffz5q2y4-nomojo6s-projects.vercel.app/. It includes the verified batches above plus the Studios section and remaining-time labels. Vercel built successfully and the browser showed Fight Club's studios and 2h 18m left from real saved playback. Open audit items include provider-level unavailable-episode signals, embedded-player errors, and AniList-specific franchise and voice-cast data.

## Homepage synopsis

Vercel preview: https://keyframe-lw589faqu-nomojo6s-projects.vercel.app/. The Home hero uses complete sentences instead of CSS ellipsis. It measures against the previous three-line allowance, with a complete first sentence as the fallback if that sentence is longer. Browser checks on Blade Runner 2099 showed two complete sentences at 590px of text width and one at 358px.
