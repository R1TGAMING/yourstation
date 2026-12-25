import { connection } from "next/server";
import { matchEdgeCache, putEdgeCache } from "@/lib/edge-cache";
import { handleProviderApi } from "@/lib/provider-api";

type Context = {
  params: Promise<{ category: string; provider: string; path?: string[] }>;
};

function isUncacheablePath(pathname: string): boolean {
  return pathname.includes("/stream") || pathname.includes("/dash/");
}

async function respondWithCache(
  cacheable: boolean,
  request: Request,
  response: Response,
): Promise<Response> {
  if (!cacheable || response.status !== 200 || !response.body) return response;
  const headers = new Headers(response.headers);
  if (!headers.has("Cache-Control")) {
    headers.set(
      "Cache-Control",
      "public, max-age=60, s-maxage=300, stale-while-revalidate=600",
    );
  }
  const cachedResponse = new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
  await putEdgeCache(request, cachedResponse.clone());
  return cachedResponse;
}

function route(method: "GET" | "HEAD") {
  return async function handler(
    request: Request,
    context: Context,
  ): Promise<Response> {
    await connection();
    const cacheable =
      method === "GET" && !isUncacheablePath(new URL(request.url).pathname);
    if (cacheable) {
      const hit = await matchEdgeCache(request);
      if (hit) return hit;
    }
    const response = await handleProviderApi(method, request, context);
    return respondWithCache(cacheable, request, response);
  };
}

export const GET = route("GET");
export const HEAD = route("HEAD");
