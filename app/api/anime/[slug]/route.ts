import { connection } from "next/server";
import { apiResponse } from "@/lib/api-response";
import {
  isValidAnimeSlug,
  normalizeAnimeSlug,
  scrapeAnimeDetail,
} from "@/lib/samehadaku";
import { ProviderHttpError } from "@/lib/scraper";


export async function GET(
  _request: Request,
  context: RouteContext<"/api/anime/[slug]">,
): Promise<Response> {
  await connection();
  const slug = normalizeAnimeSlug((await context.params).slug);
  if (!isValidAnimeSlug(slug)) {
    return apiResponse(400, "Slug anime tidak valid", null);
  }

  try {
    const detail = await scrapeAnimeDetail(slug);
    return apiResponse(200, "Berhasil mengambil detail anime", detail);
  } catch (error) {
    if (error instanceof ProviderHttpError && error.status === 404) {
      return apiResponse(404, "Anime tidak ditemukan", null);
    }
    console.error("Gagal mengambil detail anime:", error);
    return apiResponse(500, "Gagal mengambil detail anime", null);
  }
}
