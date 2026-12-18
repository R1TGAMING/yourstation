import { catalogRouteHandler } from "@/lib/api-response";
import { scrapePopularSeries } from "@/lib/lk21";

export const GET = catalogRouteHandler(scrapePopularSeries, {
  ok: "Berhasil mengambil series populer",
  error: "Gagal mengambil series populer",
});
