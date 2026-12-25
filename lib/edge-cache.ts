type EdgeCache = {
  match(request: Request): Promise<Response | undefined>;
  put(request: Request, response: Response): Promise<void>;
};

function getEdgeCache(): EdgeCache | null {
  const storage = (globalThis as { caches?: { default?: EdgeCache } }).caches;
  return storage?.default ?? null;
}

export async function matchEdgeCache(request: Request): Promise<Response | null> {
  const cache = getEdgeCache();
  if (!cache) return null;
  try {
    return (await cache.match(request)) ?? null;
  } catch {
    return null;
  }
}

export async function putEdgeCache(
  request: Request,
  response: Response,
): Promise<void> {
  const cache = getEdgeCache();
  if (!cache) return;
  try {
    await cache.put(request, response);
  } catch {
    // Cache API is best-effort; a miss must not break the response.
  }
}
