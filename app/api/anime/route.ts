import { catalogRouteHandler } from "@/lib/api-response";
import { scrapeAnime } from "@/lib/samehadaku";

export const GET = catalogRouteHandler(scrapeAnime, {
  ok: "Berhasil mengambil daftar anime",
  error: "Gagal mengambil daftar anime",
});
