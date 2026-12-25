type ProviderEntry = {
  name: string;
  url: string;
  provider: string;
  searchUrl?: string;
  detailUrl?: string;
  apiUrl?: string;
};

export const provider: {
  film: ProviderEntry[];
  series: ProviderEntry[];
  anime: ProviderEntry[];
} = {
  film: [
    {
      name: "MoviesTV",
      url: "https://moviestv.my/",
      apiUrl: "https://moviestv.my/api/tmdb.php",
      provider: "moviestv",
    },
    {
      name: "LK21",
      url: "https://tv13.lk21official.cc/rekomendasi-film-pintar",
      searchUrl: "https://tv13.lk21official.cc/search",
      provider: "lk21",
    },
  ],
  series: [
    {
      name: "MoviesTV",
      url: "https://moviestv.my/",
      apiUrl: "https://moviestv.my/api/tmdb.php",
      provider: "moviestv",
    },
    {
      name: "MovieBox HD",
      url: "https://movieboxhd.net/web/tv-series",
      searchUrl: "https://movieboxhd.net/web/search-result",
      provider: "moviebox",
    },
  ],
  anime: [
    {
      name: "Samehadaku",
      url: "https://samehadaku.li/",
      provider: "samehadaku",
    },
  ],
};
