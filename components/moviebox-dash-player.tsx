"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

type MovieBoxDashPlayerProps = {
  src: string;
  poster?: string;
  children?: ReactNode;
};

// MovieBox DASH manifests only expose HEVC video. Browsers without HEVC MSE
// would otherwise load the audio track and show a black video frame.
const HEVC_MSE_TYPES = [
  'video/mp4; codecs="hev1.1.6.L93.90"',
  'video/mp4; codecs="hvc1.1.6.L93.90"',
];

function supportsHevcMse(): boolean {
  const mediaSource = window.MediaSource;
  if (!mediaSource?.isTypeSupported) return false;
  return HEVC_MSE_TYPES.some((type) => mediaSource.isTypeSupported(type));
}

export function MovieBoxDashPlayer({
  src,
  poster,
  children,
}: MovieBoxDashPlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    if (!supportsHevcMse()) {
      setError(
        "Browser ini tidak mendukung pemutaran HEVC. Coba browser lain seperti Safari atau Chrome terbaru.",
      );
      return;
    }
    let cancelled = false;
    let player: { reset?: () => void } | null = null;
    setError(null);

    void import("dashjs")
      .then(({ MediaPlayer }) => {
        if (cancelled) return;
        const instance = MediaPlayer().create();
        player = instance;
        instance.on("error", () => {
          if (!cancelled) {
            setError(
              "Kualitas ini tidak dapat diputar di browser Anda. Coba kualitas lain.",
            );
          }
        });
        instance.initialize(video, src, false);
      })
      .catch(() => {
        if (!cancelled) setError("Gagal memuat pemutar video.");
      });

    return () => {
      cancelled = true;
      player?.reset?.();
    };
  }, [src]);

  return (
    <div className="absolute inset-0">
      <video
        ref={videoRef}
        controls
        playsInline
        poster={poster}
        className="h-full w-full bg-black"
      >
        {children}
      </video>
      {error ? (
        <div
          role="alert"
          className="pointer-events-none absolute inset-x-0 top-0 bg-black/80 px-gutter-sm py-2 text-center font-body text-body-sm text-white"
        >
          {error}
        </div>
      ) : null}
    </div>
  );
}
