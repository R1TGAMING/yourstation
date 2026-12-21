import { connection } from "next/server";
import {
  MOVIEBOX_USER_AGENT,
  movieBoxReferer,
  playMovieBoxEpisode,
} from "@/lib/moviebox";

export const preferredRegion = "sin1";

export async function GET(request: Request): Promise<Response> {
  await connection();
  const params = new URL(request.url).searchParams;
  const subjectId = params.get("subjectId") ?? "";
  const detailPath = params.get("detailPath") ?? "";
  const se = Number.parseInt(params.get("se") ?? "", 10);
  const ep = Number.parseInt(params.get("ep") ?? "", 10);
  const res = params.get("res") ?? "480";
  const streams = await playMovieBoxEpisode(subjectId, detailPath, se, ep);
  const stream = streams.find((item) => item.resolution === res) ?? streams[0];
  const headers: Record<string, string> = {
    "User-Agent": MOVIEBOX_USER_AGENT,
    Referer: movieBoxReferer(detailPath),
    Accept: "*/*",
    Range: "bytes=0-1023",
  };
  const upstream = await fetch(stream.url, { headers, cache: "no-store" });
  const body = await upstream.text();
  return Response.json({
    streamHost: new URL(stream.url).host,
    resolution: stream.resolution,
    status: upstream.status,
    headers: Object.fromEntries(upstream.headers),
    body: body.slice(0, 1000),
  });
}
