import { filmRouteHandler } from "@/lib/api-response";
import { scrapeFeaturedFilms } from "@/lib/lk21";

export const GET = filmRouteHandler(scrapeFeaturedFilms, {
  ok: "Berhasil mengambil film unggulan",
  error: "Gagal mengambil film unggulan",
});
