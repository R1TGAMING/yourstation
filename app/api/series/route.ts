import { catalogRouteHandler } from "@/lib/api-response";
import { scrapeSeries } from "@/lib/lk21";

export const GET = catalogRouteHandler(scrapeSeries, {
  ok: "Berhasil mengambil daftar series",
  error: "Gagal mengambil daftar series",
});
