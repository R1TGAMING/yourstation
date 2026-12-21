import { catalogRouteHandler } from "@/lib/api-response";
import { scrapeFeaturedSeries } from "@/lib/moviebox";

export const GET = catalogRouteHandler(scrapeFeaturedSeries, {
  ok: "Berhasil mengambil series unggulan",
  error: "Gagal mengambil series unggulan",
});
