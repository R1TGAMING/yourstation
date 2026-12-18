import { catalogRouteHandler } from "@/lib/api-response";
import { scrapeFeaturedSeries } from "@/lib/lk21";

export const GET = catalogRouteHandler(scrapeFeaturedSeries, {
  ok: "Berhasil mengambil series unggulan",
  error: "Gagal mengambil series unggulan",
});
