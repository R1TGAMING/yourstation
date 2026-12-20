import { connection } from "next/server";
import { apiResponse } from "@/lib/api-response";
import { searchAnime } from "@/lib/samehadaku";

export async function GET(request: Request) {
  await connection();
  const params = new URL(request.url).searchParams;
  const query = (params.get("q") ?? "").trim();
  if (!query) {
    return apiResponse(400, "Parameter q wajib diisi", []);
  }

  try {
    const result = await searchAnime(query);
    return apiResponse(200, "Berhasil mencari anime", result.anime, {
      page: result.page,
      totalPages: result.totalPages,
    });
  } catch (error) {
    console.error("Gagal mencari anime:", error);
    return apiResponse(500, "Gagal mencari anime", []);
  }
}
