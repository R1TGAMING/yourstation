import { connection } from "next/server";
import {
  MOVIEBOX_USER_AGENT,
  movieBoxReferer,
  playMovieBoxEpisode,
} from "@/lib/moviebox";

const DETAIL_PATH_PATTERN = /^[A-Za-z0-9-]+$/;

async function handler(request: Request): Promise<Response> {
  await connection();
  const params = new URL(request.url).searchParams;
  const subjectId = params.get("subjectId") ?? "";
  const detailPath = params.get("detailPath") ?? "";
  const se = Number.parseInt(params.get("se") ?? "", 10);
  const ep = Number.parseInt(params.get("ep") ?? "", 10);
  const res = params.get("res") ?? "";

  if (
    !/^\d+$/.test(subjectId) ||
    !DETAIL_PATH_PATTERN.test(detailPath) ||
    !Number.isFinite(se) ||
    se < 1 ||
    !Number.isFinite(ep) ||
    ep < 1 ||
    !/^\d{3,4}$/.test(res)
  ) {
    return new Response("Permintaan stream tidak valid", { status: 400 });
  }

  try {
    const streams = await playMovieBoxEpisode(subjectId, detailPath, se, ep);
    const stream =
      streams.find((item) => item.resolution === res) ?? streams[0];
    if (!stream) {
      return new Response("Stream tidak tersedia", { status: 404 });
    }

    const headers: Record<string, string> = {
      "User-Agent": MOVIEBOX_USER_AGENT,
      Referer: movieBoxReferer(detailPath),
      Accept: "*/*",
    };
    const range = request.headers.get("range");
    if (range) headers.Range = range;

    const upstream = await fetch(stream.url, {
      headers,
      cache: "no-store",
    });
    if (!upstream.ok && upstream.status !== 206) {
      return new Response("Gagal mengambil stream", { status: upstream.status });
    }

    const responseHeaders = new Headers();
    for (const name of [
      "content-type",
      "content-length",
      "content-range",
      "accept-ranges",
      "last-modified",
      "etag",
    ]) {
      const value = upstream.headers.get(name);
      if (value) responseHeaders.set(name, value);
    }
    responseHeaders.set("Cache-Control", "no-store");

    return new Response(request.method === "HEAD" ? null : upstream.body, {
      status: upstream.status,
      headers: responseHeaders,
    });
  } catch (error) {
    console.error("Gagal proxy stream MovieBox:", error);
    return new Response("Gagal mengambil stream", { status: 502 });
  }
}

export const GET = handler;
export const HEAD = handler;
