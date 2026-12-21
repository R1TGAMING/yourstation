import { filmRouteHandler } from "@/lib/api-response";
import { scrapeFeaturedFilms } from "@/lib/moviestv";

export const GET = filmRouteHandler(scrapeFeaturedFilms, {
  ok: "Berhasil mengambil film unggulan",
  error: "Gagal mengambil film unggulan",
});
