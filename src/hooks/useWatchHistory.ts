"use client";

import { useCallback, useEffect, useState } from "react";
import {
  readStoredList,
  subscribeStoredList,
  writeStoredList,
} from "@/lib/storedList";

export interface WatchHistoryItem {
  videoId: string;
  title: string;
  channelTitle: string;
  /** 最後に見ていた位置（秒） */
  position?: number;
  /** 動画の長さ（秒） */
  duration?: number;
}

const STORAGE_KEY = "youtube-viewer-watch-history";
const MAX_ITEMS = 20;
// 見始めた直後や見終わる直前の動画は、最初から再生する
const MIN_RESUME_SECONDS = 10;
const END_MARGIN_SECONDS = 15;

export function addToWatchHistory(item: WatchHistoryItem) {
  const current = readStoredList<WatchHistoryItem>(STORAGE_KEY);
  const previous = current.find((h) => h.videoId === item.videoId);
  const others = current.filter((h) => h.videoId !== item.videoId);
  writeStoredList(
    STORAGE_KEY,
    [{ ...previous, ...item }, ...others].slice(0, MAX_ITEMS),
  );
}

export function saveWatchProgress(
  videoId: string,
  position: number,
  duration: number,
) {
  const current = readStoredList<WatchHistoryItem>(STORAGE_KEY);
  if (!current.some((h) => h.videoId === videoId)) return;
  writeStoredList(
    STORAGE_KEY,
    current.map((h) =>
      h.videoId === videoId ? { ...h, position, duration } : h,
    ),
  );
}

export function getResumePosition(videoId: string): number {
  const item = readStoredList<WatchHistoryItem>(STORAGE_KEY).find(
    (h) => h.videoId === videoId,
  );
  if (!item?.position || !item.duration) return 0;
  const canResume =
    item.position >= MIN_RESUME_SECONDS &&
    item.position <= item.duration - END_MARGIN_SECONDS;
  return canResume ? Math.floor(item.position) : 0;
}

export function useWatchHistory() {
  const [items, setItems] = useState<WatchHistoryItem[]>([]);

  useEffect(() => {
    const load = () => setItems(readStoredList<WatchHistoryItem>(STORAGE_KEY));
    load();
    return subscribeStoredList(STORAGE_KEY, load);
  }, []);

  const removeItem = useCallback((videoId: string) => {
    writeStoredList(
      STORAGE_KEY,
      readStoredList<WatchHistoryItem>(STORAGE_KEY).filter(
        (h) => h.videoId !== videoId,
      ),
    );
  }, []);

  const clearHistory = useCallback(() => writeStoredList(STORAGE_KEY, []), []);

  return { items, removeItem, clearHistory };
}
