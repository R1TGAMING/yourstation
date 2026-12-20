import { catalogRouteHandler } from "@/lib/api-response";
import { scrapePopularAnime } from "@/lib/samehadaku";

export const GET = catalogRouteHandler(scrapePopularAnime, {
  ok: "Berhasil mengambil anime populer",
  error: "Gagal mengambil anime populer",
});
