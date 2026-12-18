import { connection } from "next/server";
import type { ApiMeta, ApiResponse as ApiEnvelope, Film } from "@/lib/film";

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

export function filmRouteHandler(
  loader: () => Promise<Film[]>,
  messages: { ok: string; error: string },
) {
  return async function GET(): Promise<Response> {
    await connection();
    try {
      return apiResponse(200, messages.ok, await loader());
    } catch (error) {
      console.error(`${messages.error}:`, error);
      return apiResponse(500, messages.error, []);
    }
  };
}

export const catalogRouteHandler = filmRouteHandler;
