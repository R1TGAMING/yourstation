import { catalogRouteHandler } from "@/lib/api-response";
import { scrapeRecommendedSeries } from "@/lib/moviebox";

export const GET = catalogRouteHandler(scrapeRecommendedSeries, {
  ok: "Berhasil mengambil rekomendasi series",
  error: "Gagal mengambil rekomendasi series",
});
