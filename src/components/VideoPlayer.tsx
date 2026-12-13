"use client";

import { useEffect, useState } from "react";
import { useFavoriteVideos } from "@/hooks/useFavoriteVideos";
import { addToWatchHistory } from "@/hooks/useWatchHistory";
import { fetchVideoInfo, type VideoInfo } from "@/lib/youtube";

interface VideoPlayerProps {
  videoId: string;
}

// YouTube IFrame APIスクリプトは使わず、埋め込みiframeを直接描画する。
// APIスクリプトの読み込みに一度失敗すると、ページを再読み込みするまで
// どの動画も再生できなくなる問題があったため。
export function VideoPlayer({ videoId }: VideoPlayerProps) {
  const params = new URLSearchParams({ rel: "0", autoplay: "1" });
  const [info, setInfo] = useState<VideoInfo | null>(null);
  const { isFavorite, addFavorite, removeFavorite } = useFavoriteVideos();
  const favorite = isFavorite(videoId);

  // 動画情報の取得に失敗しても、再生自体には影響させない
  useEffect(() => {
    const controller = new AbortController();
    setInfo(null);
    fetchVideoInfo(videoId, controller.signal)
      .then((result) => {
        if (!result || controller.signal.aborted) return;
        setInfo(result);
        addToWatchHistory({ videoId, ...result });
      })
      .catch((error) => {
        if (!controller.signal.aborted) {
          console.error("Failed to load video info:", error);
        }
      });
    return () => controller.abort();
  }, [videoId]);

  const handleToggleFavorite = () => {
    if (favorite) {
      removeFavorite(videoId);
    } else if (info) {
      addFavorite({
        videoId,
        ...info,
        thumbnailUrl: `https://i.ytimg.com/vi/${videoId}/mqdefault.jpg`,
        publishedAt: "",
      });
    }
  };

  return (
    <div>
      <div className="relative w-full" style={{ paddingBottom: "56.25%" }}>
        <iframe
          key={videoId}
          src={`https://www.youtube.com/embed/${encodeURIComponent(videoId)}?${params}`}
          title={info?.title ?? "YouTube video player"}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
          className="absolute top-0 left-0 h-full w-full overflow-hidden rounded-lg shadow-2xl"
        />
      </div>
      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          {info && (
            <>
              <h2 className="text-lg font-semibold break-words">
                {info.title}
              </h2>
              <p className="text-sm text-gray-400">{info.channelTitle}</p>
            </>
          )}
        </div>
        <div className="flex shrink-0 flex-col items-start gap-2 sm:items-end">
          {(info || favorite) && (
            <button
              type="button"
              onClick={handleToggleFavorite}
              aria-pressed={favorite}
              className="px-4 py-2 bg-gray-700 hover:bg-gray-600 rounded-lg transition-colors"
            >
              <span className={favorite ? "text-red-500" : "text-gray-300"}>
                {favorite ? "♥" : "♡"}
              </span>{" "}
              {favorite ? "お気に入りから削除" : "お気に入りに追加"}
            </button>
          )}
          <a
            href={`https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm text-gray-400 underline hover:text-gray-200"
          >
            再生できない場合はYouTubeで開く ↗
          </a>
        </div>
      </div>
    </div>
  );
}
