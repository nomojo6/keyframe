export type CatalogueKind = "movie" | "tv";

export const catalogue = {
  movie: {
    path: "/movies",
    label: "Movies",
    genres: [[28, "Action"], [878, "Sci-fi"], [53, "Thriller"], [35, "Comedy"], [27, "Horror"]],
    collections: { popular: "Popular movies", top_rated: "Top-rated movies", now_playing: "Now playing", upcoming: "Upcoming movies" },
  },
  tv: {
    path: "/tv",
    label: "TV shows",
    genres: [[18, "Drama"], [35, "Comedy"], [80, "Crime"], [10765, "Sci-fi & fantasy"], [9648, "Mystery"]],
    collections: { popular: "Popular TV", top_rated: "Top-rated TV", on_the_air: "On the air", airing_today: "Airing today" },
  },
} as const;
