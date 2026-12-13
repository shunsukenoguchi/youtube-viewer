"use client";

import { useCallback, useEffect, useState } from "react";
import {
  readStoredList,
  subscribeStoredList,
  writeStoredList,
} from "@/lib/storedList";

export interface FavoriteVideo {
  videoId: string;
  title: string;
  thumbnailUrl: string;
  channelTitle: string;
  /** URLから直接登録した動画では空文字 */
  publishedAt: string;
}

const STORAGE_KEY = "youtube-viewer-favorite-videos";

export function useFavoriteVideos() {
  const [favorites, setFavorites] = useState<FavoriteVideo[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    const load = () => setFavorites(readStoredList<FavoriteVideo>(STORAGE_KEY));
    load();
    setIsLoaded(true);
    return subscribeStoredList(STORAGE_KEY, load);
  }, []);

  // 他のコンポーネントや別タブの変更を上書きしないよう、最新の保存内容を元に更新する
  const addFavorite = useCallback((video: FavoriteVideo) => {
    const current = readStoredList<FavoriteVideo>(STORAGE_KEY);
    if (!current.some((f) => f.videoId === video.videoId)) {
      writeStoredList(STORAGE_KEY, [...current, video]);
    }
  }, []);

  const removeFavorite = useCallback((videoId: string) => {
    writeStoredList(
      STORAGE_KEY,
      readStoredList<FavoriteVideo>(STORAGE_KEY).filter(
        (f) => f.videoId !== videoId,
      ),
    );
  }, []);

  const isFavorite = useCallback(
    (videoId: string) => {
      return favorites.some((f) => f.videoId === videoId);
    },
    [favorites],
  );

  const toggleFavorite = useCallback(
    (video: FavoriteVideo) => {
      if (isFavorite(video.videoId)) {
        removeFavorite(video.videoId);
      } else {
        addFavorite(video);
      }
    },
    [addFavorite, isFavorite, removeFavorite],
  );

  return {
    favorites,
    isLoaded,
    addFavorite,
    removeFavorite,
    isFavorite,
    toggleFavorite,
  };
}
