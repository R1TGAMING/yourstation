import { matchEdgeCache, putEdgeCache } from "@/lib/edge-cache";
import { isAllowedPosterHost } from "@/lib/poster";

const MAX_BYTES = 12 * 1024 * 1024;
const FETCH_TIMEOUT = 10_000;
const CACHE_CONTROL = "public, max-age=31536000, s-maxage=31536000, immutable";

type ImagesBinding = {
  input(stream: ReadableStream<Uint8Array>): {
    output(options: {
      format: "image/webp";
      quality?: number;
    }): Promise<{
      response(options?: { headers?: HeadersInit }): Response;
    }>;
  };
};

async function getImagesBinding(): Promise<ImagesBinding | undefined> {
  try {
    const runtime = "cloudflare:workers";
    const mod = (await import(/* @vite-ignore */ runtime)) as {
      env?: { IMAGES?: ImagesBinding };
    };
    return mod.env?.IMAGES;
  } catch {
    return undefined;
  }
}

function fail(status: number, message: string): Response {
  return new Response(message, {
    status,
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}

async function cachePoster(request: Request, response: Response): Promise<Response> {
  if (response.status === 200) {
    await putEdgeCache(request, response.clone());
  }
  return response;
}

export async function GET(request: Request): Promise<Response> {
  const rawUrl = new URL(request.url).searchParams.get("url");
  if (!rawUrl) return fail(400, "Parameter url wajib diisi");

  let source: URL;
  try {
    source = new URL(rawUrl);
  } catch {
    return fail(400, "URL poster tidak valid");
  }
  if (
    source.protocol !== "https:" ||
    !isAllowedPosterHost(source.hostname)
  ) {
    return fail(400, "Host poster tidak diizinkan");
  }

  const cached = await matchEdgeCache(request);
  if (cached) return cached;

  try {
    const upstream = await fetch(source.href, {
      headers: {
        Accept: "image/webp,image/avif,image/jpeg,image/png,image/*;q=0.8",
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
      },
      signal: AbortSignal.timeout(FETCH_TIMEOUT),
    });
    if (!upstream.ok) return fail(502, "Gagal mengambil poster");

    const contentType = upstream.headers.get("content-type") ?? "";
    if (!contentType.toLowerCase().startsWith("image/")) {
      return fail(502, "Sumber bukan gambar");
    }
    const length = Number(upstream.headers.get("content-length") ?? "0");
    if (length > MAX_BYTES) return fail(413, "Poster terlalu besar");

    const bytes = new Uint8Array(await upstream.arrayBuffer());
    if (bytes.byteLength > MAX_BYTES) return fail(413, "Poster terlalu besar");

    const images = await getImagesBinding();
    if (images) {
      try {
        const body = new Response(bytes).body;
        if (body) {
          const result = await images
            .input(body)
            .output({ format: "image/webp", quality: 80 });
          return cachePoster(
            request,
            result.response({
              headers: { "Cache-Control": CACHE_CONTROL },
            }),
          );
        }
      } catch (error) {
        console.warn(
          "Cloudflare Images gagal mengonversi poster, memakai gambar asli:",
          error,
        );
      }
    }

    return cachePoster(
      request,
      new Response(bytes, {
        headers: {
          "Content-Type": contentType,
          "Content-Length": String(bytes.byteLength),
          "Cache-Control": CACHE_CONTROL,
        },
      }),
    );
  } catch (error) {
    console.error("Gagal mengambil poster:", error);
    return fail(502, "Gagal mengambil poster");
  }
}
