import { catalogRouteHandler } from "@/lib/api-response";
import { scrapeRecommendedSeries } from "@/lib/lk21";

export const GET = catalogRouteHandler(scrapeRecommendedSeries, {
  ok: "Berhasil mengambil rekomendasi series",
  error: "Gagal mengambil rekomendasi series",
});
