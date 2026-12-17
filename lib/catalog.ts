export type Category = "FILM" | "SERIES" | "ANIME";

export type AccessType = "Gratis" | "Langganan";

export type Title = {
  slug: string;
  title: string;
  category: Category;
  year: number;
  rating: number;
  platform: string;
  access: AccessType;
  synopsis: string;
  poster: string;
};

export const seedTitles: Title[] = [
  {
    slug: "stranger-things",
    title: "Stranger Things",
    category: "SERIES",
    year: 2016,
    rating: 8.6,
    platform: "Netflix",
    access: "Langganan",
    synopsis:
      "Anak-anak di Hawkins menghadapi kekuatan supranatural dan rahasia gelap laboratorium pemerintah.",
    poster: "/posters/stranger-things.jpg",
  },
  {
    slug: "the-last-of-us",
    title: "The Last of Us",
    category: "SERIES",
    year: 2023,
    rating: 8.8,
    platform: "Max",
    access: "Langganan",
    synopsis:
      "Dua penyintas melintasi Amerika yang hancur akibat pandemi jamur demi menjaga harapan terakhir umat manusia.",
    poster: "/posters/the-last-of-us.jpg",
  },
  {
    slug: "squid-game",
    title: "Squid Game",
    category: "SERIES",
    year: 2021,
    rating: 8.0,
    platform: "Netflix",
    access: "Langganan",
    synopsis:
      "Ratusan orang terjerat dalam permainan anak-anak mematikan demi hadiah uang yang mengubah hidup.",
    poster: "/posters/squid-game.jpg",
  },
  {
    slug: "succession",
    title: "Succession",
    category: "SERIES",
    year: 2018,
    rating: 8.9,
    platform: "Max",
    access: "Langganan",
    synopsis:
      "Perebutan kekuasaan di antara anggota keluarga media raksasa yang saling menjatuhkan.",
    poster: "/posters/succession.jpg",
  },
  {
    slug: "house-of-the-dragon",
    title: "House of the Dragon",
    category: "SERIES",
    year: 2022,
    rating: 8.4,
    platform: "Max",
    access: "Langganan",
    synopsis:
      "Perang saudara Dinasti Targaryen memperebutkan takhta besi dan naga.",
    poster: "/posters/house-of-the-dragon.jpg",
  },
  {
    slug: "gadis-kretek",
    title: "Gadis Kretek",
    category: "SERIES",
    year: 2023,
    rating: 7.9,
    platform: "Netflix",
    access: "Langganan",
    synopsis:
      "Kisah cinta dan rahasia di balik industri kretek Indonesia yang terjalin lintas generasi.",
    poster: "/posters/gadis-kretek.jpg",
  },
  {
    slug: "pertaruhan-the-series",
    title: "Pertaruhan The Series",
    category: "SERIES",
    year: 2022,
    rating: 7.5,
    platform: "Vidio",
    access: "Gratis",
    synopsis:
      "Dua sahabat terjerumus ke dunia gelap perjudian demi melunasi utang dan ambisi.",
    poster: "/posters/pertaruhan-the-series.jpg",
  },
  {
    slug: "frieren",
    title: "Frieren: Beyond Journey's End",
    category: "ANIME",
    year: 2023,
    rating: 8.9,
    platform: "Bstation",
    access: "Gratis",
    synopsis:
      "Setelah mengalahkan Raja Iblis, penyihir elf Frieren memulai perjalanan sunyi untuk memahami makna waktu dan kehidupan manusia.",
    poster: "/posters/frieren.jpg",
  },
  {
    slug: "solo-leveling",
    title: "Solo Leveling",
    category: "ANIME",
    year: 2024,
    rating: 8.4,
    platform: "Crunchyroll",
    access: "Langganan",
    synopsis:
      "Sung Jinwoo, pemburu terlemah, bangkit dengan sistem misterius yang memungkinkannya naik level tanpa batas.",
    poster: "/posters/solo-leveling.jpg",
  },
  {
    slug: "cyberpunk-edgerunners",
    title: "Cyberpunk: Edgerunners",
    category: "ANIME",
    year: 2022,
    rating: 8.3,
    platform: "Netflix",
    access: "Langganan",
    synopsis:
      "Seorang anak jalanan di Night City mengejar mimpi menjadi legenda sebagai edgerunner.",
    poster: "/posters/cyberpunk-edgerunners.jpg",
  },
  {
    slug: "jujutsu-kaisen",
    title: "Jujutsu Kaisen",
    category: "ANIME",
    year: 2020,
    rating: 8.5,
    platform: "Vidio",
    access: "Gratis",
    synopsis:
      "Yuji Itadori menelan kutukan terkuat dan bergabung dengan sekolah penyihir jujutsu untuk melawannya.",
    poster: "/posters/jujutsu-kaisen.jpg",
  },
  {
    slug: "gundam-gquuuuuux",
    title: "Mobile Suit Gundam GQuuuuuuX",
    category: "ANIME",
    year: 2025,
    rating: 7.8,
    platform: "Prime Video",
    access: "Langganan",
    synopsis:
      "Dua pilot muda terseret ke dalam konflik antar koloni di tengah perang mobile suit.",
    poster: "/posters/gundam-gquuuuuux.jpg",
  },
  {
    slug: "your-name",
    title: "Your Name.",
    category: "ANIME",
    year: 2016,
    rating: 8.4,
    platform: "Bstation",
    access: "Gratis",
    synopsis:
      "Dua remaja yang tak pernah bertemu bertukar tubuh dan menjalin ikatan melampaui ruang dan waktu.",
    poster: "/posters/your-name.jpg",
  },
  {
    slug: "rurouni-kenshin",
    title: "Rurouni Kenshin",
    category: "ANIME",
    year: 2023,
    rating: 7.7,
    platform: "Crunchyroll",
    access: "Langganan",
    synopsis:
      "Kenshin Himura, pendekar pedang legenda, berjuang menebus masa lalunya di era Meiji.",
    poster: "/posters/rurouni-kenshin.jpg",
  },
];

export type HeroSlide = {
  slug: string;
  badge: string;
  title: string;
  synopsis: string;
  image: string;
};

export function titlesByCategory(category: Category): Title[] {
  return seedTitles.filter((item) => item.category === category);
}
