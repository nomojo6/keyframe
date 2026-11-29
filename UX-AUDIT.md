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
| 11 | Offers a site-owned mute or unmute button | Pending |
| 12 | Loops the trailer through the embed | Keep KeyFrame's requested advance-on-end behavior |
| 13 | Pauses carousel rotation on hover | Added in checkpoint |
| 14 | Pauses carousel rotation on keyboard focus | Added in checkpoint |
| 15 | Observes page visibility | Pending |
| 16 | Checks reduced-motion settings before starting trailer | Already present |
| 17 | Checks browser data-saving settings | Pending |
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
| 28 | Prepares the next backdrop for smoother transition | Pending |
| 29 | Uses a placeholder before artwork finishes loading | Pending |
| 30 | Uses an ambient layer derived from backdrop imagery | Keep KeyFrame's unfiltered artwork and red glow |

## Home and catalogue

Sources: [Home](https://framextv.cc/assets/HomePage-HZsh4-BA.js), [Movies](https://framextv.cc/assets/MoviesPage-MYOYLfiR.js), [TV](https://framextv.cc/assets/TVPage-C8ivtRW-.js), [Filters](https://framextv.cc/assets/DiscoveryFilterBar-X5Z5D3kj.js).

| ID | Observed FrameXTV detail | KeyFrame action |
| --- | --- | --- |
| 31 | Continue Watching appears prominently on Home | Already present |
| 32 | Home also surfaces saved titles | Pending |
| 33 | Trending separates from popularity | Already present |
| 34 | Home offers a new releases row | Evaluate against current Now Playing and Upcoming rows |
| 35 | Home curates action titles | Pending |
| 36 | Home curates science fiction titles | Pending |
| 37 | Home curates thrillers | Pending |
| 38 | Home curates comedies | Pending |
| 39 | Movie browsing offers a movie-specific search entry | Pending |
| 40 | TV browsing offers a TV-specific search entry | Pending |
| 41 | Movies expose a Now Playing path | Already present on Home |
| 42 | Movies expose a Top Rated path | Already present |
| 43 | TV surfaces currently airing series | Already present on Home |
| 44 | TV surfaces a crime entry point | Pending |
| 45 | TV surfaces a mystery entry point | Pending |
| 46 | Empty discovery results make reset available | Already present |
| 47 | Home includes a developer marketing block | Omit from the main viewing journey |
| 48 | Home includes a separate sharing promotion | Keep sharing at point of intent |

## Search, sharing and recovery

Sources: [Search](https://framextv.cc/assets/SearchPage-BLI_qus2.js), [Share](https://framextv.cc/assets/ShareModal-__CwRljg.js), [404](https://framextv.cc/assets/NotFoundPage-Ci3xbfQN.js).

| ID | Observed FrameXTV detail | KeyFrame action |
| --- | --- | --- |
| 49 | Search has an explicit clear-query control | Already present in quick search via native input |
| 50 | Search has sorting | Pending |
| 51 | Search shows previous and next pages | Compare with existing load-more behavior |
| 52 | Search indicates when results are loading | Already present in quick search |
| 53 | Empty search suggests popular queries | Pending |
| 54 | Search error includes a retry action | Pending |
| 55 | Share exposes a selectable URL | Added in checkpoint |
| 56 | Share confirms when copying succeeds | Added in checkpoint |
| 57 | Share can open the system share sheet | Added in checkpoint |
| 58 | Share offers site-specific social shortcuts | Evaluate whether native sharing covers the need |
| 59 | 404 links home | Added in checkpoint |
| 60 | 404 offers a direct catalogue exit | Pending |
| 61 | 404 offers search | Global search remains available on the KeyFrame 404 |

## Library and playback

Sources: [Continue Watching card](https://framextv.cc/assets/ContinueWatchingCard-D6gDPIF-.js), [History](https://framextv.cc/assets/HistoryPage-DL3y3yp4.js), [My List](https://framextv.cc/assets/MyListPage-CwXPPB87.js), [Watch screen](https://framextv.cc/assets/WatchPage-C9WDcP4H.js), [TV detail](https://framextv.cc/assets/TVDetailPage-BwxteXn_.js).

| ID | Observed FrameXTV detail | KeyFrame action |
| --- | --- | --- |
| 62 | Continue Watching cards use a Resume action | Already present via history links |
| 63 | Continue Watching removal is available directly on its cards | Pending |
| 64 | History says that progress is stored on the device | Pending |
| 65 | History supports removal of an individual title | Already present |
| 66 | History offers a confirmed clear-all action | Pending |
| 67 | History offers a discovery route when empty | Pending |
| 68 | My List empty state explains the bookmark action | Already present |
| 69 | My List empty state offers both Movie and TV entry points | TV link pending |
| 70 | My List offers category filtering | Pending |
| 71 | My List supports confirmed clear-all | Pending |
| 72 | Player surfaces startup feedback | Already present |
| 73 | Playback error offers retry | Pending |
| 74 | Playback error offers an exit to details | Already present on title page |
| 75 | Resume distinguishes continuing from restarting | Pending, requires reliable playback telemetry |
| 76 | Watch screen offers previous episode | Pending |
| 77 | Watch screen offers next episode | Pending |
| 78 | Watch screen labels the first-episode boundary | Pending |
| 79 | Watch screen labels the final-episode boundary | Pending |
| 80 | Watch screen offers a browsable episode selector | Already present below player |
| 81 | Next episode can be cancelled during countdown | Pending, requires reliable end-of-playback events |
| 82 | Autoplay can be disabled | Pending for episode transitions |
| 83 | Up Next allows starting immediately | Pending |
| 84 | Shows keyboard shortcuts in a dismissible dialog | Pending |
| 85 | TV details mark unreleased episodes | Pending |
| 86 | TV details mark unavailable episodes | Pending |
| 87 | Watch screen carries a crypto promotion into the viewing flow | Keep KeyFrame's playback area free of promotions |
