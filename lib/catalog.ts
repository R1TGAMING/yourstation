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

export type HeroSlide = {
  slug: string;
  badge: string;
  title: string;
  synopsis: string;
  image: string;
};
