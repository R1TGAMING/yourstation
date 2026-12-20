import { connection } from "next/server";
import { apiResponse } from "@/lib/api-response";
import {
  isValidAnimeSlug,
  normalizeAnimeSlug,
  scrapeAnimeEpisode,
} from "@/lib/samehadaku";
import { ProviderHttpError } from "@/lib/scraper";


export async function GET(
  _request: Request,
  context: RouteContext<"/api/anime/episode/[slug]">,
): Promise<Response> {
  await connection();
  const slug = normalizeAnimeSlug((await context.params).slug);
  if (!isValidAnimeSlug(slug)) {
    return apiResponse(400, "Slug episode tidak valid", null);
  }

  try {
    const stream = await scrapeAnimeEpisode(slug);
    return apiResponse(200, "Berhasil mengambil episode anime", stream);
  } catch (error) {
    if (error instanceof ProviderHttpError && error.status === 404) {
      return apiResponse(404, "Episode tidak ditemukan", null);
    }
    console.error("Gagal mengambil episode anime:", error);
    return apiResponse(500, "Gagal mengambil episode anime", null);
  }
}
