import { connection } from "next/server";
import { apiResponse } from "@/lib/api-response";
import { searchMovieBoxSeries } from "@/lib/moviebox";

function parsePage(value: string | null): number {
  const parsed = Number.parseInt(value ?? "1", 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 1;
}

export async function GET(request: Request) {
  await connection();
  const params = new URL(request.url).searchParams;
  const query = (params.get("q") ?? "").trim();
  if (!query) {
    return apiResponse(400, "Parameter q wajib diisi", []);
  }

  const page = parsePage(params.get("page"));
  try {
    const result = await searchMovieBoxSeries(query, page);
    return apiResponse(200, "Berhasil mencari series", result.films, {
      page: result.page,
      totalPages: result.totalPages,
    });
  } catch (error) {
    console.error("Gagal mencari series:", error);
    return apiResponse(500, "Gagal mencari series", []);
  }
}
