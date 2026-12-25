import type { ApiMeta, ApiResponse as ApiEnvelope } from "@/lib/film";

const CACHE_CONTROL =
  "public, max-age=60, s-maxage=300, stale-while-revalidate=600";

export function apiResponse<T>(
  status: number,
  message: string,
  data: T,
  meta?: ApiMeta,
): Response {
  const payload: ApiEnvelope<T> = {
    status,
    message,
    data,
    ...(meta ? { meta } : {}),
  };
  return Response.json(payload, {
    status,
    ...(status === 200 ? { headers: { "Cache-Control": CACHE_CONTROL } } : {}),
  });
}
