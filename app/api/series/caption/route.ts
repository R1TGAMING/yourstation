import { connection } from "next/server";
import {
  MOVIEBOX_USER_AGENT,
  findMovieBoxCaption,
  movieBoxReferer,
} from "@/lib/moviebox";

const DETAIL_PATH_PATTERN = /^[A-Za-z0-9-]+$/;

function srtToVtt(input: string): string {
  if (input.trimStart().startsWith("WEBVTT")) return input;
  const body = input
    .replace(/\r/g, "")
    .replace(/(^|\n)\d+\n(?=\d{2}:\d{2}:\d{2},\d{3} -->)/g, "$1")
    .replace(/(\d{2}:\d{2}:\d{2}),(\d{3})/g, "$1.$2");
  return `WEBVTT\n\n${body}`;
}

export async function GET(request: Request): Promise<Response> {
  await connection();
  const params = new URL(request.url).searchParams;
  const subjectId = params.get("subjectId") ?? "";
  const detailPath = params.get("detailPath") ?? "";
  const se = Number.parseInt(params.get("se") ?? "", 10);
  const ep = Number.parseInt(params.get("ep") ?? "", 10);
  const lang = params.get("lang") ?? "";

  if (
    !/^\d+$/.test(subjectId) ||
    !DETAIL_PATH_PATTERN.test(detailPath) ||
    !Number.isFinite(se) ||
    se < 1 ||
    !Number.isFinite(ep) ||
    ep < 1 ||
    !/^[a-zA-Z_-]{2,15}$/.test(lang)
  ) {
    return new Response("Permintaan subtitle tidak valid", { status: 400 });
  }

  try {
    const caption = await findMovieBoxCaption(
      subjectId,
      detailPath,
      se,
      ep,
      lang,
    );
    if (!caption) {
      return new Response("Subtitle tidak tersedia", { status: 404 });
    }

    const upstream = await fetch(caption.url, {
      headers: {
        "User-Agent": MOVIEBOX_USER_AGENT,
        Referer: movieBoxReferer(detailPath),
        Accept: "*/*",
      },
      cache: "no-store",
    });
    if (!upstream.ok) {
      return new Response("Gagal mengambil subtitle", {
        status: upstream.status,
      });
    }

    const body = srtToVtt(await upstream.text());
    return new Response(body, {
      status: 200,
      headers: {
        "Content-Type": "text/vtt; charset=utf-8",
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("Gagal proxy subtitle MovieBox:", error);
    return new Response("Gagal mengambil subtitle", { status: 502 });
  }
}
