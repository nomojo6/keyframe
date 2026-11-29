# FrameXTV and KeyFrame UX audit

The public FrameXTV frontend bundles listed in each section support static observations. They show code paths and labels, which still need runtime verification when behavior matters. A finding describes one identifiable detail. Proposed implications and implementation status are recorded separately.

## Featured hero

Source: [Hero](https://framextv.cc/assets/Hero-DsHWcJ5M.js), [HeroTrailer](https://framextv.cc/assets/HeroTrailer-CDSZEzJb.js) and the four user screenshots.

| ID | Observed FrameXTV detail | KeyFrame action |
| --- | --- | --- |
| 1 | Uses separate title-logo artwork over the backdrop | Added in checkpoint |
| 2 | Retains a text heading when logo artwork is unavailable | Added in checkpoint |
| 3 | Loads title metadata before using logo artwork | Added in checkpoint |
| 4 | Keeps artwork as the initial hero surface | Already present |
| 5 | Delays trailer startup | Already present |
| 6 | Fades the trailer layer in | Already present |
| 7 | Trailer starts muted | Already present |
| 8 | Hides standard YouTube controls | Already present |
| 9 | Ignores pointer input on the embedded video | Already present |
| 10 | Excludes the iframe from tab order | Already present |
| 11 | Offers a site-owned mute or unmute button | Added an explicit Trailer sound button |
| 12 | Loops the trailer through the embed | Keep KeyFrame's requested advance-on-end behavior |
| 13 | Pauses carousel rotation on hover | Added in checkpoint |
| 14 | Pauses carousel rotation on keyboard focus | Added in checkpoint |
| 15 | Observes page visibility | Added background-tab preview suspension |
| 16 | Checks reduced-motion settings before starting trailer | Already present |
| 17 | Checks browser data-saving settings | Added to the autoplay preference |
| 18 | Uses per-title slide selectors | Already present |
| 19 | Gives slide selectors title-specific accessible names | Already present |
| 20 | Identifies a featured movie versus a series | Already present |
| 21 | Makes playback the main action | Already present |
| 22 | Offers a separate route to details | Already present |
| 23 | Offers sharing from the hero | Added in checkpoint |
| 24 | Shows an indicator for the active slide | Already present |
| 25 | Uses a black gradient to keep text legible | Already present |
| 26 | In the supplied screenshot, player controls can appear behind the site's hero controls | Keep KeyFrame controls outside the embedded player |
| 27 | Uses a desktop thumbnail strip with a wider active thumbnail | Evaluate whether this improves orientation at typical viewport sizes |
| 28 | Prepares the next backdrop for smoother transition | Home prefetches the next backdrop at low priority when the page is visible and data saving is off. |
| 29 | Uses a placeholder before artwork finishes loading | Added a shaped hero placeholder and an artwork-loading state. |
| 30 | Uses an ambient layer derived from backdrop imagery | Keep KeyFrame's unfiltered artwork and red glow |

## Home and catalogue

Sources: [Home](https://framextv.cc/assets/HomePage-HZsh4-BA.js), [Movies](https://framextv.cc/assets/MoviesPage-MYOYLfiR.js), [TV](https://framextv.cc/assets/TVPage-C8ivtRW-.js), [Filters](https://framextv.cc/assets/DiscoveryFilterBar-X5Z5D3kj.js).

| ID | Observed FrameXTV detail | KeyFrame action |
| --- | --- | --- |
| 31 | Continue Watching appears prominently on Home | Already present |
| 32 | Home also surfaces saved titles | Added a watchlist rail on Home. |
| 33 | Trending separates from popularity | Already present |
| 34 | Home offers a new releases row | Evaluate against current Now Playing and Upcoming rows |
| 35 | Home curates action titles | Added a movie Action shortcut. |
| 36 | Home curates science fiction titles | Added separate movie and TV sci-fi shortcuts. |
| 37 | Home curates thrillers | Added a movie Thriller shortcut. |
| 38 | Home curates comedies | Added distinct movie and TV Comedy shortcuts. |
| 39 | Movie browsing offers a movie-specific search entry | Added movie-only search backed by the TMDB movie search endpoint. |
| 40 | TV browsing offers a TV-specific search entry | Added TV-only search backed by the TMDB TV search endpoint. |
| 41 | Movies expose a Now Playing path | Already present on Home |
| 42 | Movies expose a Top Rated path | Already present |
| 43 | TV surfaces currently airing series | Already present on Home |
| 44 | TV surfaces a crime entry point | Added a TV Crime shortcut. |
| 45 | TV surfaces a mystery entry point | Added a TV Mystery shortcut. |
| 46 | Empty discovery results make reset available | Already present |
| 47 | Home includes a developer marketing block | Omit from the main viewing journey |
| 48 | Home includes a separate sharing promotion | Keep sharing at point of intent |

## Search, sharing and recovery

Sources: [Search](https://framextv.cc/assets/SearchPage-BLI_qus2.js), [Share](https://framextv.cc/assets/ShareModal-__CwRljg.js), [404](https://framextv.cc/assets/NotFoundPage-Ci3xbfQN.js).

| ID | Observed FrameXTV detail | KeyFrame action |
| --- | --- | --- |
| 49 | Search has an explicit clear-query control | Already present in quick search via native input |
| 50 | Search has sorting | Added relevance, title and rating sorting for loaded results. |
| 51 | Search shows previous and next pages | Search now uses shareable page links. Catalogue grids retain Load more. |
| 52 | Search indicates when results are loading | Already present in quick search |
| 53 | Empty search suggests popular queries | Added example searches on the empty search screen. |
| 54 | Search error includes a retry action | Added a retry button. |
| 55 | Share exposes a selectable URL | Added in checkpoint |
| 56 | Share confirms when copying succeeds | Added in checkpoint |
| 57 | Share can open the system share sheet | Added in checkpoint |
| 58 | Share offers site-specific social shortcuts | Evaluate whether native sharing covers the need |
| 59 | 404 links home | Added in checkpoint |
| 60 | 404 offers a direct catalogue exit | Added a Movies shortcut on the 404. |
| 61 | 404 offers search | Global search remains available on the KeyFrame 404 |

## Library and playback

Sources: [Continue Watching card](https://framextv.cc/assets/ContinueWatchingCard-D6gDPIF-.js), [History](https://framextv.cc/assets/HistoryPage-DL3y3yp4.js), [My List](https://framextv.cc/assets/MyListPage-CwXPPB87.js), [Watch screen](https://framextv.cc/assets/WatchPage-C9WDcP4H.js), [TV detail](https://framextv.cc/assets/TVDetailPage-BwxteXn_.js).

| ID | Observed FrameXTV detail | KeyFrame action |
| --- | --- | --- |
| 62 | Continue Watching cards use a Resume action | Already present via history links |
| 63 | Continue Watching removal is available directly on its cards | Added Hide to Home cards. It keeps the full History entry and resume timestamp. |
| 64 | History says that progress is stored on the device | Added local storage context on Library. |
| 65 | History supports removal of an individual title | Already present |
| 66 | History offers a confirmed clear-all action | Added confirmation before clearing history. |
| 67 | History offers a discovery route when empty | Added a Home link in empty history. |
| 68 | My List empty state explains the bookmark action | Already present |
| 69 | My List empty state offers both Movie and TV entry points | TV link pending Added separate Movie and TV links. |
| 70 | My List offers category filtering | Added All, Movies and TV filters. |
| 71 | My List supports confirmed clear-all | Added confirmation before clearing the watchlist. |
| 72 | Player surfaces startup feedback | Already present |
| 73 | Playback error offers retry | Added for playback URL request failures |
| 74 | Playback error offers an exit to details | Already present on title page |
| 75 | Resume distinguishes continuing from restarting | Added a restart control and saved timestamp resume for frameXTV. |
| 76 | Watch screen offers previous episode | Previous episode now crosses to the last episode of the preceding season. |
| 77 | Watch screen offers next episode | Next episode now crosses to the first episode of the following season. |
| 78 | Watch screen labels the first-episode boundary | The player labels the first-episode boundary. |
| 79 | Watch screen labels the final-episode boundary | The player labels the final-episode boundary. |
| 80 | Watch screen offers a browsable episode selector | Already present below player |
| 81 | Next episode can be cancelled during countdown | Added a cancellable countdown for supported frameXTV playback. |
| 82 | Autoplay can be disabled | Added a browser-local autoplay setting, off by default. |
| 83 | Up Next allows starting immediately | Added Play now to the Up Next panel. |
| 84 | Shows keyboard shortcuts in a dismissible dialog | Added the keyboard shortcuts dialog. |
| 85 | TV details mark unreleased episodes | Added a date-based availability label and disabled episode selection. |
| 86 | TV details mark unavailable episodes | Pending |
| 87 | Watch screen carries a crypto promotion into the viewing flow | Keep KeyFrame's playback area free of promotions |

## Cards and rails

Sources: [MediaCard](https://framextv.cc/assets/MediaCard-Bwn_Tnbk.js), [DiscoveryRail](https://framextv.cc/assets/DiscoveryRail-Bz-fuOt3.js), [RailParts](https://framextv.cc/assets/RailParts-CjvJeQwF.js), [ContinueWatchingCard](https://framextv.cc/assets/ContinueWatchingCard-D6gDPIF-.js).

88. Card sizes change across breakpoints. Keep KeyFrame's fluid widths.
89. Rail cards keep a stable width instead of shrinking to fit. Already present.
90. The same card supports flexible grid sizing. Already present.
91. Poster loading has a skeleton state within individual cards. Added a skeleton inside each poster while it loads.
92. Posters fade in after loading. Posters fade in after loading. The transition respects reduced motion.
93. A failed poster resolves to a readable fallback instead of a broken image. Added.
94. Poster requests are lazy. Already present.
95. Posters request asynchronous decoding. Added.
96. Card labels distinguish film, series, and anime types. Movie and TV already present.
97. Card year and type omit the separator if the year is missing. Added.
98. The bookmark label identifies the title. Added.
99. Saved bookmarks use a filled icon. Already present.
100. Save controls expose a text hint for saved versus unsaved state. KeyFrame uses a pressed state.
101. Card links can distinguish detail navigation from playback. Already present in Continue Watching.
102. Episode cards can display season and episode identifiers. Continue Watching displays season and episode identifiers.
103. Movie cards can display runtime in the lower metadata row. Pending.
104. The score is rendered as a distinct poster overlay. Already present.
105. The card has a visible play affordance on interaction. Continue Watching posters show a play symbol on hover or focus.
106. Rail headers can show a supporting description. Reserve for rails whose meaning is unclear.
107. Rail headers can show an item count. Evaluate when count helps.
108. Rail headers support a See All destination. Added collection links on Home that open and paginate the source collection.
109. Rail arrow names identify their associated rail. Added.
110. Rails listen to scroll position. Added.
111. Rails recalculate edge state when resized. Added.
112. Rails use smooth arrow scrolling. Already present, now respects reduced motion.
113. Empty rails are removed from the layout. Already present.
114. Discovery rails can render either a row or grid. KeyFrame already uses both, pending a user switch.
115. Recommendation rails have dedicated left and right actions. Already present.
116. Resume cards show a remaining-time label. Added where frameXTV reports duration and progress.
117. Resume cards show a progress bar. Added a progress bar and elapsed/total time on Continue Watching cards.
118. Resume cards repeat the direct link on the title line. Keep a single clear card link.
119. Resume cards have a text fallback when poster loading fails. Added through the shared card.
120. Resume art uses an enlarged decorative background behind the poster. Keep KeyFrame's cleaner full-color artwork.

## Search and discovery controls

Sources: [App shell](https://framextv.cc/assets/index-DvMX4GhI.js), [Search](https://framextv.cc/assets/SearchPage-BLI_qus2.js), [Filters](https://framextv.cc/assets/DiscoveryFilterBar-X5Z5D3kj.js).

121. Global search advertises its shortcut in the button. Already present.
122. Quick search includes a targeted message when no quick results exist. Added a message directing zero quick matches to full search.
123. Quick search allows individual recent-query removal. Added an individual remove button for each recent term.
124. Full search has its own query field. Added an editable search field on the results screen.
125. Full search focuses the input on entry. The empty search page focuses its field. Deep-linked results leave focus alone.
126. Full search disables submit for blank input. Added a disabled state for blank queries.
127. Escape clears a populated full-search field. Added Escape to clear the search field.
128. Escape leaves an empty full-search field. Pending, assess expected keyboard behavior.
129. Full search has a distinct submit action with an accessible name. Added a dedicated Search button.
130. Search filters expose their selected category to assistive technology. Added pressed state to media category filters.
131. Search categories use icons alongside text. Keep readable text without extra chrome.
132. Search shows a returned-title count. Added the visible result count, labelled as results shown.
133. Pagination groups its controls in a named navigation region. Search and review pagination use named navigation regions.
134. Pagination identifies the current numbered page. The current page uses aria-current.
135. Pagination includes a short page window with ellipses. Pagination shows a short window with ellipses.
136. Previous page is disabled at the start. Previous is disabled on page one.
137. Next page is disabled at the end. Next is disabled at the final page.
138. Pagination smooth-scrolls to the results. Page changes focus and scroll to the results, respecting reduced motion.
139. Search has a title-specific browser tab label. Added.
140. Missing results echo the user's query. Added the query to the empty-results message.
141. Missing results offer to clear the query. Added a clear-search link.
142. Search errors have a distinct heading. Added a separate search error heading.
143. Search displays a grid of loading skeletons. Added loading skeletons to full search.
144. Search allows direct entry from a popular query chip. Added example searches as clickable chips.
145. Discovery exposes genre as a named control. Already present.
146. Discovery exposes year as a named control. Already present.
147. Discovery exposes minimum rating as a named control. Already present.
148. Discovery exposes sort order as a named control. Already present.
149. Discovery can sort by oldest first. Added oldest-first sorting.
150. Discovery filter changes reset pagination. Results are now keyed by collection and criteria, and obsolete requests are ignored.
151. Discovery filter state is represented in query parameters. Already present.
152. Discovery layout selection uses a labelled segmented control. Catalogue has URL-persisted Grid and List controls.
153. Discovery shows result count after load. Added loaded title counts.
154. Discovery handles loading, error and zero results as separate states. Already present.
155. Discovery surfaces raw errors in some rails. Prefer clear user-facing language with retry.
156. Anime can filter by seasonal quarter. The TMDB anime catalogue filters by year and calendar quarter.
157. Anime can filter for airing versus completed. Pending if KeyFrame adds AniList.
158. Type-specific search disables its Find button until text is entered. Added.
159. Search has a warning display separate from full request failure. Pending if APIs return partial results.
160. Search results include type and ID in item identity. Already present.

## Title pages and episodes

Sources: [DetailFacts](https://framextv.cc/assets/DetailFacts-uqLClETy.js), [Movie detail](https://framextv.cc/assets/MovieDetailPage-DPlOUjOg.js), [TV detail](https://framextv.cc/assets/TVDetailPage-BwxteXn_.js), [Season selector](https://framextv.cc/assets/SeasonSelector-DyZnyDf8.js), [Release state](https://framextv.cc/assets/releaseState-C2N0ZwEQ.js).

161. Title detail can open the trailer in a dialog. Added the title trailer dialog.
162. Trailer dialog labels itself with the trailer name. The dialog uses the selected video title as its accessible name.
163. Trailer dialog supports Escape. Escape closes the native dialog.
164. Clicking outside the trailer dialog closes it. Clicking the backdrop closes the dialog.
165. Trailer dialog stops clicks inside from dismissing it. Clicks in the dialog content stay inside it.
166. Trailer dialog locks background scrolling while open. Background scrolling is locked while the dialog is open.
167. Trailer dialog focuses a close action. The dialog starts on Close trailer and restores focus after closing.
168. Trailer iframe can enter fullscreen. Added fullscreen to the dedicated trailer iframe.
169. Runtime is rendered as hours and minutes where applicable. Added hours and minutes formatting.
170. Detail chooses a teaser when a trailer isn't available. The trailer action prefers a trailer, then a teaser.
171. Detail distinguishes movie and series metadata. Already present.
172. Details show the original title when it differs from the displayed title. Added a distinct original-title line when different.
173. The tagline has a distinct line beneath the logo. Already present.
174. Details can render a poster when no backdrop exists. Added a poster fallback for a missing backdrop.
175. Details use responsive poster/backdrop art. The title page uses responsive poster/backdrop sources.
176. Important title artwork gets elevated fetch priority. Already present for the first featured backdrop.
177. Detail shows a production status label. Already present.
178. Detail normalizes underscored status names for display. Added.
179. Detail can show studios. Added where TMDB supplies production companies.
180. Detail limits the number of visible genre labels. Keep KeyFrame's clickable genres and check wrapping.
181. Longer synopses offer expansion. Added responsive Read more and Show less controls.
182. Expansion is shown only when synopsis content overflows. The synopsis toggle appears only when the clamped text overflows.
183. Details display actual viewed progress when available. The title hero now shows available progress alongside Continue Watching and History.
184. Details present a resume cue near the primary action. Added a Resume action with the saved episode and timestamp where available.
185. Unreleased title actions explain why playback is unavailable. Unreleased details show a scheduled date or a release notice and keep the trailer action.
186. The release explanation accommodates keyboard interaction. Pending.
187. Release checks can use movie production status. Movies with no release date use known production statuses.
188. Release checks can use a future calendar date. Known future dates are compared against the viewer’s local date.
189. Episodic release checks can use the specific episode air date. TV playback and navigation check the selected episode’s air date.
190. Season choices display the episode count beside the name. Already present.
191. Season choices can use horizontal chips instead of a dropdown. The playback episode picker uses chips and the main title page keeps its compact selector.
192. The selected season can scroll into view. The active season scrolls into view inside the episode picker.
193. Episode controls include the episode number in their accessible name. Already present in visible content.
194. Episode play controls can use the episode's title. Already present.
195. Missing movie and TV details have type-specific recovery headings. Added distinct movie and TV not-found headings.
196. Detail errors offer a retry. Added a retry action for recoverable detail requests.
197. Detail errors offer a catalogue search exit. Added Search catalogue and Home recovery links.
198. Related titles appear after the main facts and actions. Already present.
199. Recommendations distinguish related franchise titles in anime detail. Pending if AniList is added.
200. Anime cast distinguishes characters and voice actors. Pending if AniList is added.

## Watch flow, progress and library

Sources: [Watch](https://framextv.cc/assets/WatchPage-C9WDcP4H.js), [Progress](https://framextv.cc/assets/watchProgress-DoNZTp1F.js), [History](https://framextv.cc/assets/HistoryPage-DL3y3yp4.js), [My List](https://framextv.cc/assets/MyListPage-CwXPPB87.js).

201. Watch has a dedicated back action. Added Back to details near playback.
202. Watch has a theatre toggle. Added theatre mode and a fullscreen action.
203. Watch includes a save action near the player. KeyFrame save remains in the hero.
204. Watch includes a share action near the player. KeyFrame share remains in the hero.
205. Watch can show a separate stream startup status. Already present.
206. Playback failure explains that the provider may be temporarily unavailable. Pending where provider feedback is available.
207. A resume prompt can be dismissed. Pending with telemetry.
208. The restart action labels its destination time. Added Restart from beginning to the frameXTV player tools.
209. The episode drawer has a distinct close action. The episode picker has a close button and Escape support.
210. The episode chooser identifies what is currently playing. Added the current season and episode near the player.
211. The next-episode prompt shows countdown progress. Added a 10-second progress indicator.
212. Autoplay-off prompts explicitly state that playback waits for the user. Added an Autoplay is off message with a Play now button.
213. Keyboard guide states that controls apply to desktop browsers. The guide specifies that shortcuts apply when focus is on the KeyFrame page.
214. Keyboard guide advertises its own shortcut. The keyboard guide can be opened with the question-mark shortcut.
215. A missing watch title offers recovery back to details. KeyFrame keeps playback within details.
216. Unreleased watch state has a dedicated return button. Pending with release guards.
217. Watch retains a route to cast and trailers without losing the title context. Already present on the same page.
218. Movies use title-level progress keys. Already present.
219. TV progress is keyed by season and episode. Added independent TV season and episode keys. Home shows one recent entry per title.
220. Progress updates emit a change notification. Already present in-process via store subscriptions.
221. Progress storage handles read failures. Already present.
222. Progress storage handles write failures. Already present.
223. Progress display can format short remaining times in minutes. Added.
224. Progress display handles hour-long remaining durations. Added.
225. Progress display supports hour and minute playback positions. Added H:MM:SS and M:SS formatting in history and resume labels.
226. History separates completed and in-progress entries. History now has separate In progress and Completed sections.
227. Completed entries use Watch Again rather than Resume. Added Watch again to completed entries.
228. The history-clear prompt explicitly describes the data that will be removed. Added an explanation of what clearing history removes.
229. History offers Cancel before removing all entries. Added a Cancel action in the confirmation dialog.
230. My List shows the total saved count. Already present in tab count.
231. A category with no matches has its own empty state. Added a category-specific watchlist empty state.
232. List clearing and history clearing are independent actions. Added independent actions for history and watchlist.
233. A long history can compete with active resume entries. Prioritize current items separately if history grows.
234. An account popover offers direct routes to My List and History. KeyFrame keeps both in My Library.
235. Financial promotion in the account menu dilutes catalogue navigation. Keep KeyFrame's account and library controls focused.

## App shell, navigation and trailer discovery

Sources: [App shell](https://framextv.cc/assets/index-DvMX4GhI.js), [Reels](https://framextv.cc/assets/ReelsPage-B8mihH33.js), [Share dialog](https://framextv.cc/assets/ShareModal-__CwRljg.js).

236. The site logo is a named home control. Already present.
237. Mobile navigation has an explicit accessible label. Added a main-navigation landmark label.
238. Footer repeats key browse destinations. Footer links to the catalogue and trailer destinations.
239. Footer links to saved titles and history. Footer links to Watchlist and History.
240. A PWA install prompt explains the home-screen benefit. Evaluate against interruption cost.
241. The install prompt can be dismissed. Required if added.
242. An app-wide error view offers reload. Route error recovery offers reload and retry.
243. An app-wide error view also offers return home. Route error recovery offers a Home link.
244. A relaunch modal explains that saved titles and progress survive redesign. Useful only for a migration.
245. The modal's community and third-party links create extra first-visit choices. Keep KeyFrame's entry focused on viewing.
246. Reels has a dedicated loading state. The trailer discovery screen has a video-shaped loading placeholder.
247. Reels distinguishes an empty feed from a failed request. Trailer discovery separates request failure from an empty feed.
248. Reels shows a title-specific unavailable-trailer message. Pending for a separate preview surface.
249. Reels has independently labelled previous and next actions. Trailer discovery has Previous trailer and Next trailer actions.
250. Share includes the media type in context. KeyFrame shares the canonical title link with the title as metadata.
