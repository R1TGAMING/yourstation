import { filmRouteHandler } from "@/lib/api-response";
import { scrapeFilms } from "@/lib/moviestv";

export const GET = filmRouteHandler(scrapeFilms, {
  ok: "Berhasil mengambil daftar film",
  error: "Gagal mengambil daftar film",
});
