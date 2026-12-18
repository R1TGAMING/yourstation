import { connection } from "next/server";
import { apiResponse } from "@/lib/api-response";
import { scrapeFilmDetailBySlug } from "@/lib/lk21";
import { ProviderHttpError } from "@/lib/scraper";

const SLUG_PATTERN = /^[a-z0-9-]+$/;

export async function GET(
  _request: Request,
  context: RouteContext<"/api/film/[slug]">,
): Promise<Response> {
  await connection();
  const { slug } = await context.params;
  if (!SLUG_PATTERN.test(slug)) {
    return apiResponse(400, "Slug film tidak valid", null);
  }

  try {
    const detail = await scrapeFilmDetailBySlug(slug);
    return apiResponse(200, "Berhasil mengambil detail film", detail);
  } catch (error) {
    if (error instanceof ProviderHttpError && error.status === 404) {
      return apiResponse(404, "Film tidak ditemukan", null);
    }
    console.error("Gagal mengambil detail film:", error);
    return apiResponse(500, "Gagal mengambil detail film", null);
  }
}
