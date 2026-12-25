"use client";

import { useEffect, useMemo, useRef, useState } from "react";

type PlayerStream = {
  id: string;
  url: string;
  language: string;
  height: number | null;
};

type PlayerSubtitle = {
  label: string;
  lang: "id" | "en";
  url: string;
};

type MoviesTvPlayerProps = {
  streams: PlayerStream[];
  subtitles: PlayerSubtitle[];
  poster?: string;
  title: string;
};

function languageLabel(language: string): string {
  const padded = language.toLowerCase();
  if (padded.includes("indonesia")) return "Indonesia";
  if (padded.includes("english")) return "Inggris";
  if (padded.includes("hindi")) return "Hindi";
  return language;
}

/**
 * Human label for a subtitle track. Multiple Indonesian/English tracks exist,
 * so number them per language ("Indonesia 1", "Indonesia 2", ...).
 */
function subtitleLabel(
  subtitle: PlayerSubtitle,
  index: number,
  subtitles: PlayerSubtitle[],
): string {
  const base = subtitle.lang === "id" ? "Indonesia" : "Inggris";
  const sameLangBefore = subtitles
    .slice(0, index + 1)
    .filter((item) => item.lang === subtitle.lang).length;
  const sameLangTotal = subtitles.filter(
    (item) => item.lang === subtitle.lang,
  ).length;
  return sameLangTotal > 1 ? `${base} ${sameLangBefore}` : base;
}

function heightLabel(height: number | null): string {
  return height ? `${height}p` : "Auto";
}

export function MoviesTvPlayer({
  streams,
  subtitles,
  poster,
  title,
}: MoviesTvPlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const hlsRef = useRef<{ destroy: () => void } | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Pick the highest-quality stream by default (keeping source order on ties).
  const sortedStreams = useMemo(() => {
    return [...streams].sort((a, b) => (b.height ?? 0) - (a.height ?? 0));
  }, [streams]);

  const [streamIndex, setStreamIndex] = useState(0);
  const [subtitleIndex, setSubtitleIndex] = useState(0);

  const activeStream = sortedStreams[streamIndex] ?? sortedStreams[0] ?? null;

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !activeStream) return;
    let cancelled = false;
    setError(null);

    const onError = () => {
      if (!cancelled) setError("Video tidak dapat diputar. Coba kualitas lain.");
    };

    void import("hls.js")
      .then(({ default: Hls }) => {
        if (cancelled) return;
        hlsRef.current?.destroy();
        if (Hls.isSupported()) {
          const hls = new Hls({ enableWorker: true });
          hlsRef.current = hls;
          hls.on(Hls.Events.ERROR, (_event, data) => {
            if (data.fatal) onError();
          });
          hls.loadSource(activeStream.url);
          hls.attachMedia(video);
        } else if (video.canPlayType("application/vnd.apple.mpegurl")) {
          video.src = activeStream.url;
        } else {
          setError("Browser ini tidak mendukung pemutaran HLS.");
        }
      })
      .catch(() => {
        if (!cancelled) setError("Gagal memuat pemutar video.");
      });

    return () => {
      cancelled = true;
      hlsRef.current?.destroy();
      hlsRef.current = null;
    };
  }, [activeStream]);

  // Apply the chosen subtitle track to the native <video> textTracks.
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const apply = () => {
      const tracks = video.textTracks;
      for (let i = 0; i < tracks.length; i++) {
        tracks[i].mode = i === subtitleIndex - 1 ? "showing" : "disabled";
      }
    };
    apply();
    video.textTracks.addEventListener("addtrack", apply);
    return () => video.textTracks.removeEventListener("addtrack", apply);
  }, [subtitleIndex, subtitles]);

  if (streams.length === 0) {
    return (
      <div className="absolute inset-0 flex items-center justify-center px-gutter-lg text-center font-body text-body-md text-on-surface-muted">
        Stream belum tersedia untuk episode ini.
      </div>
    );
  }

  return (
    <div className="absolute inset-0 flex flex-col">
      <video
        ref={videoRef}
        controls
        playsInline
        preload="metadata"
        poster={poster}
        crossOrigin="anonymous"
        onError={() => setError("Video tidak dapat diputar. Coba kualitas lain.")}
        className="h-full w-full bg-black"
      >
        {subtitles.map((subtitle, index) => (
          <track
            key={`${subtitle.label}-${index}`}
            kind="subtitles"
            label={subtitleLabel(subtitle, index, subtitles)}
            srcLang={subtitle.lang}
            src={subtitle.url}
          />
        ))}
      </video>

      <div className="flex flex-wrap items-center gap-gutter-sm border-t border-border-subtle bg-surface-elevated p-gutter-sm">
        <label className="flex items-center gap-gutter-xs font-label text-label-md text-on-surface-muted">
          Kualitas
          <select
            name="quality"
            value={String(streamIndex)}
            onChange={(event) => setStreamIndex(Number(event.target.value))}
            className="h-9 rounded border border-border-subtle bg-surface-elevated px-2 font-label text-label-md text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            {sortedStreams.map((stream, index) => (
              <option key={`${stream.id}-${index}`} value={String(index)}>
                {heightLabel(stream.height)} ·{" "}
                {languageLabel(stream.language)}
              </option>
            ))}
          </select>
        </label>

        <label className="flex items-center gap-gutter-xs font-label text-label-md text-on-surface-muted">
          Subtitle
          <select
            name="subtitle"
            value={String(subtitleIndex)}
            onChange={(event) => setSubtitleIndex(Number(event.target.value))}
            className="h-9 rounded border border-border-subtle bg-surface-elevated px-2 font-label text-label-md text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <option value="0">Mati</option>
            {subtitles.map((subtitle, index) => (
              <option key={`${subtitle.label}-${index}`} value={String(index + 1)}>
                {subtitleLabel(subtitle, index, subtitles)}
              </option>
            ))}
          </select>
        </label>
      </div>

      {error ? (
        <p
          role="alert"
          className="px-gutter-sm py-2 font-body text-body-sm text-accent-free"
        >
          {error}
        </p>
      ) : null}

      <span className="sr-only">{title}</span>
    </div>
  );
}
