"use client";

import { useEffect, useRef, useState } from "react";
import { getResumePosition, saveWatchProgress } from "@/hooks/useWatchHistory";

const YOUTUBE_ORIGIN = "https://www.youtube.com";
const SAVE_INTERVAL_SECONDS = 5;

interface YouTubeEmbedProps {
  videoId: string;
  title: string;
}

function formatTime(totalSeconds: number) {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = String(Math.floor(totalSeconds % 60)).padStart(2, "0");
  return hours > 0
    ? `${hours}:${String(minutes).padStart(2, "0")}:${seconds}`
    : `${minutes}:${seconds}`;
}

// 動画ごとにkeyを変えて使う。再生位置はiframeとのpostMessageで受け取る。
// 受け取れない場合も、続きから再生できないだけで再生自体には影響しない。
export function YouTubeEmbed({ videoId, title }: YouTubeEmbedProps) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [startAt] = useState(() => getResumePosition(videoId));
  const [showResumeNotice, setShowResumeNotice] = useState(startAt > 0);
  const [src] = useState(() => {
    const params = new URLSearchParams({
      rel: "0",
      autoplay: "1",
      enablejsapi: "1",
      origin: window.location.origin,
    });
    if (startAt > 0) params.set("start", String(startAt));
    return `${YOUTUBE_ORIGIN}/embed/${encodeURIComponent(videoId)}?${params}`;
  });

  useEffect(() => {
    let connected = false;
    let position = 0;
    let duration = 0;
    let savedPosition = startAt;

    const save = () => {
      if (position > 0 && duration > 0 && position !== savedPosition) {
        savedPosition = position;
        saveWatchProgress(videoId, position, duration);
      }
    };

    const handleMessage = (e: MessageEvent) => {
      if (
        e.origin !== YOUTUBE_ORIGIN ||
        e.source !== iframeRef.current?.contentWindow ||
        typeof e.data !== "string"
      ) {
        return;
      }
      try {
        const { info } = JSON.parse(e.data);
        connected = true;
        if (typeof info?.duration === "number") duration = info.duration;
        if (typeof info?.currentTime === "number") position = info.currentTime;
      } catch {
        return;
      }
      if (Math.abs(position - savedPosition) >= SAVE_INTERVAL_SECONDS) save();
    };

    // プレイヤーの準備ができて応答が来るまで、通知の開始を依頼し続ける
    const timer = window.setInterval(() => {
      if (connected) {
        window.clearInterval(timer);
        return;
      }
      iframeRef.current?.contentWindow?.postMessage(
        JSON.stringify({ event: "listening", id: videoId, channel: "widget" }),
        YOUTUBE_ORIGIN,
      );
    }, 500);

    window.addEventListener("message", handleMessage);
    window.addEventListener("pagehide", save);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("message", handleMessage);
      window.removeEventListener("pagehide", save);
      save();
    };
  }, [videoId, startAt]);

  const handleRestart = () => {
    iframeRef.current?.contentWindow?.postMessage(
      JSON.stringify({ event: "command", func: "seekTo", args: [0, true] }),
      YOUTUBE_ORIGIN,
    );
    setShowResumeNotice(false);
  };

  return (
    <>
      <div className="relative w-full" style={{ paddingBottom: "56.25%" }}>
        <iframe
          ref={iframeRef}
          src={src}
          title={title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
          className="absolute top-0 left-0 h-full w-full overflow-hidden rounded-lg shadow-2xl"
        />
      </div>
      {showResumeNotice && (
        <p className="mt-3 text-sm text-gray-300">
          前回の続き（{formatTime(startAt)}）から再生しています{" "}
          <button
            type="button"
            onClick={handleRestart}
            className="ml-2 underline hover:text-white"
          >
            最初から見る
          </button>
        </p>
      )}
    </>
  );
}
