import sharp from "sharp";
import { isAllowedPosterHost } from "@/lib/poster";

const MAX_BYTES = 12 * 1024 * 1024;
const FETCH_TIMEOUT = 10_000;
const CACHE_CONTROL = "public, max-age=31536000, s-maxage=31536000, immutable";

function fail(status: number, message: string): Response {
  return new Response(message, {
    status,
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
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

    const buffer = Buffer.from(await upstream.arrayBuffer());
    if (buffer.byteLength > MAX_BYTES) return fail(413, "Poster terlalu besar");

    const webp = await sharp(buffer)
      .rotate()
      .webp({ quality: 80, effort: 4 })
      .toBuffer();

    return new Response(new Uint8Array(webp), {
      headers: {
        "Content-Type": "image/webp",
        "Content-Length": String(webp.byteLength),
        "Cache-Control": CACHE_CONTROL,
      },
    });
  } catch (error) {
    console.error("Gagal mengonversi poster ke webp:", error);
    return fail(502, "Gagal mengonversi poster");
  }
}
