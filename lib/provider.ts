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
      name: "LK21",
      url: "https://tv13.lk21official.cc/rekomendasi-film-pintar",
      searchUrl: "https://tv13.lk21official.cc/search",
      // Series pages 302 from the film host to a JS interstitial; this host
      // serves the real detail markup and redirects on to a live mirror.
      detailUrl: "https://dramamu.lk21.de",
      provider: "lk21",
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
