import { catalogRouteHandler } from "@/lib/api-response";
import { scrapeFeaturedAnime } from "@/lib/samehadaku";

export const GET = catalogRouteHandler(scrapeFeaturedAnime, {
  ok: "Berhasil mengambil anime unggulan",
  error: "Gagal mengambil anime unggulan",
});
