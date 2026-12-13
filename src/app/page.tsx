"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { VideoPlayer } from "@/components/VideoPlayer";
import { useWatchHistory } from "@/hooks/useWatchHistory";
import { extractYouTubeVideoId, looksLikeUrl } from "@/lib/youtube";

export default function Home() {
  const router = useRouter();
  const [input, setInput] = useState("");
  const [videoId, setVideoId] = useState("");
  const [error, setError] = useState("");
  const { items: watchHistory, removeItem, clearHistory } = useWatchHistory();

  // URLの ?v= に表示を合わせる（再読み込み・ブックマーク・共有・戻る/進む用）
  useEffect(() => {
    const syncFromUrl = () => {
      const v = new URLSearchParams(window.location.search).get("v");
      const id = v ? extractYouTubeVideoId(`https://youtu.be/${v}`) : null;
      setVideoId(id ?? "");
      setInput(id ? `https://youtu.be/${id}` : "");
      setError("");
    };
    syncFromUrl();
    window.addEventListener("popstate", syncFromUrl);
    return () => window.removeEventListener("popstate", syncFromUrl);
  }, []);

  const playVideo = (id: string) => {
    setError("");
    setVideoId(id);
    if (id !== videoId) {
      history.pushState(null, "", `?v=${id}`);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const value = input.trim();

    if (!value) {
      setError("YouTube URLまたは検索キーワードを入力してください");
      return;
    }

    const id = extractYouTubeVideoId(value);
    if (id) {
      playVideo(id);
      return;
    }

    if (looksLikeUrl(value)) {
      setError("有効なYouTube URLを入力してください");
      return;
    }

    router.push(`/search?q=${encodeURIComponent(value)}&mode=video`);
  };

  const handleClear = () => {
    setInput("");
    setVideoId("");
    setError("");
    history.replaceState(null, "", window.location.pathname);
  };

  // YouTubeのURLを貼り付けたら、ボタンを押さなくても再生する
  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const text = e.clipboardData.getData("text").trim();
    const id = extractYouTubeVideoId(text);
    if (id) {
      // 既存の入力と混ざらないよう、貼り付けた内容で置き換える
      e.preventDefault();
      setInput(text);
      playVideo(id);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 to-gray-800 text-white p-4 sm:p-8">
      <div className="max-w-6xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl sm:text-4xl font-bold">YouTube Viewer</h1>
          <div className="flex gap-2">
            <Link
              href="/favorites"
              className="px-4 py-2 bg-gray-700 hover:bg-gray-600 rounded-lg transition-colors"
            >
              お気に入り
            </Link>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mb-8">
          <div className="flex flex-col sm:flex-row gap-4">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onPaste={handlePaste}
              placeholder="YouTube URLまたは検索キーワードを入力"
              aria-label="YouTube URLまたは検索キーワード"
              className="flex-1 px-4 py-3 rounded-lg bg-gray-700 border border-gray-600 focus:outline-none focus:border-blue-500 text-white placeholder-gray-400"
            />
            <button
              type="submit"
              className="px-6 py-3 bg-blue-600 hover:bg-blue-700 rounded-lg font-semibold transition-colors"
            >
              表示・検索
            </button>
            {videoId && (
              <button
                type="button"
                onClick={handleClear}
                className="px-6 py-3 bg-gray-600 hover:bg-gray-700 rounded-lg font-semibold transition-colors"
              >
                クリア
              </button>
            )}
          </div>
        </form>

        {error && (
          <div className="mb-6 rounded-lg border border-red-700 bg-red-900/50 p-4">
            <p className="text-red-200">{error}</p>
          </div>
        )}

        {videoId && <VideoPlayer videoId={videoId} />}

        {!videoId && watchHistory.length > 0 && (
          <section>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-2xl font-bold">最近見た動画</h2>
              <button
                type="button"
                onClick={() => {
                  if (window.confirm("視聴履歴をすべて削除しますか？")) {
                    clearHistory();
                  }
                }}
                className="text-sm text-gray-400 underline hover:text-gray-200"
              >
                履歴をすべて削除
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
              {watchHistory.map((video) => (
                <div
                  key={video.videoId}
                  className="relative h-full bg-gray-800 rounded-2xl overflow-hidden transition-all shadow-lg hover:bg-gray-700 focus-within:ring-2 focus-within:ring-blue-500"
                >
                  <button
                    type="button"
                    onClick={() => removeItem(video.videoId)}
                    aria-label={`「${video.title}」を履歴から削除`}
                    title="履歴から削除"
                    className="absolute top-2 right-2 z-10 h-9 w-9 bg-gray-900/80 hover:bg-red-600 rounded-full transition-colors"
                  >
                    ×
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setInput(`https://youtu.be/${video.videoId}`);
                      playVideo(video.videoId);
                    }}
                    className="flex h-full w-full cursor-pointer flex-col text-left"
                  >
                    <Image
                      src={`https://i.ytimg.com/vi/${video.videoId}/mqdefault.jpg`}
                      alt=""
                      width={320}
                      height={180}
                      className="w-full aspect-video object-cover"
                    />
                    <div className="h-1 w-full bg-gray-700" aria-hidden="true">
                      {video.position && video.duration ? (
                        <div
                          className="h-full bg-red-600"
                          style={{
                            width: `${Math.min(100, (video.position / video.duration) * 100)}%`,
                          }}
                        />
                      ) : null}
                    </div>
                    <div className="p-3 sm:p-4">
                      <h3 className="mb-2 line-clamp-2 text-sm font-semibold sm:text-base">
                        {video.title}
                      </h3>
                      <p className="text-xs text-gray-400 sm:text-sm">
                        {video.channelTitle}
                      </p>
                    </div>
                  </button>
                </div>
              ))}
            </div>
          </section>
        )}

        {!videoId && watchHistory.length === 0 && (
          <div className="text-center text-gray-400 mt-16">
            <p className="text-lg mb-2">
              YouTube URLを貼り付けるか、見たい動画を検索
            </p>
            <p className="text-sm">
              URLはその場で再生、キーワードは動画検索を表示します
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
