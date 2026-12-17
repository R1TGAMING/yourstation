import { filmRouteHandler } from "@/lib/api-response";
import { scrapeRecommendedFilms } from "@/lib/lk21";

export const GET = filmRouteHandler(scrapeRecommendedFilms, {
  ok: "Berhasil mengambil rekomendasi film",
  error: "Gagal mengambil rekomendasi film",
});
