import { catalogRouteHandler } from "@/lib/api-response";
import { scrapeRecommendedAnime } from "@/lib/samehadaku";

export const GET = catalogRouteHandler(scrapeRecommendedAnime, {
  ok: "Berhasil mengambil rekomendasi anime",
  error: "Gagal mengambil rekomendasi anime",
});
