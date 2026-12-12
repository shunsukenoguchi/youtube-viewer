interface VideoPlayerProps {
  videoId: string;
}

// YouTube IFrame APIスクリプトは使わず、埋め込みiframeを直接描画する。
// APIスクリプトの読み込みに一度失敗すると、ページを再読み込みするまで
// どの動画も再生できなくなる問題があったため。
export function VideoPlayer({ videoId }: VideoPlayerProps) {
  const params = new URLSearchParams({ rel: "0", autoplay: "1" });

  return (
    <div>
      <div className="relative w-full" style={{ paddingBottom: "56.25%" }}>
        <iframe
          key={videoId}
          src={`https://www.youtube.com/embed/${encodeURIComponent(videoId)}?${params}`}
          title="YouTube video player"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
          className="absolute top-0 left-0 h-full w-full overflow-hidden rounded-lg shadow-2xl"
        />
      </div>
      <div className="mt-2 flex justify-end">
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
  );
}
