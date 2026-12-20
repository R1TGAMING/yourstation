export const provider = {
  film: [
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
