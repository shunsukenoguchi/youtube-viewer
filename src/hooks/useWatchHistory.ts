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
}

const STORAGE_KEY = "youtube-viewer-watch-history";
const MAX_ITEMS = 20;

export function addToWatchHistory(item: WatchHistoryItem) {
  const others = readStoredList<WatchHistoryItem>(STORAGE_KEY).filter(
    (h) => h.videoId !== item.videoId,
  );
  writeStoredList(STORAGE_KEY, [item, ...others].slice(0, MAX_ITEMS));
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
