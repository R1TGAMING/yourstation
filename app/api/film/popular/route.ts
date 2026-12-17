import { filmRouteHandler } from "@/lib/api-response";
import { scrapePopularFilms } from "@/lib/lk21";

export const GET = filmRouteHandler(scrapePopularFilms, {
  ok: "Berhasil mengambil film populer",
  error: "Gagal mengambil film populer",
});
