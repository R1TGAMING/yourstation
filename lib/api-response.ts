import type { ApiMeta, ApiResponse as ApiEnvelope } from "@/lib/film";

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
  return Response.json(payload, { status });
}
