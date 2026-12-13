const CACHE_PREFIX = "youtube-viewer-search:";
const CACHE_TTL_MS = 10 * 60 * 1000;

export interface SearchResponse<T> {
  items?: T[];
  nextPageToken?: string;
  prevPageToken?: string;
}

function readCache<T>(key: string): SearchResponse<T> | null {
  try {
    const cached = JSON.parse(sessionStorage.getItem(key) ?? "null");
    if (cached && Date.now() - cached.savedAt < CACHE_TTL_MS) {
      return cached.data;
    }
    sessionStorage.removeItem(key);
  } catch {
    // キャッシュが使えなくても検索は続ける
  }
  return null;
}

function writeCache(key: string, data: unknown) {
  try {
    sessionStorage.setItem(key, JSON.stringify({ savedAt: Date.now(), data }));
  } catch {
    // 容量超過などで保存できなくても検索結果には影響しない
  }
}

// YouTube Data APIの検索は1回ごとのクォータ消費が大きいため、
// 同じ条件の結果はタブ内で10分間使い回す。
export async function searchYouTube<T>(
  conditions: Record<string, string>,
  errorPrefix: string,
): Promise<SearchResponse<T>> {
  const apiKey = process.env.NEXT_PUBLIC_YOUTUBE_API_KEY;
  if (!apiKey) {
    throw new Error(
      "YouTube API Keyが設定されていません。.env.localファイルにNEXT_PUBLIC_YOUTUBE_API_KEYを設定してください。",
    );
  }

  const params = new URLSearchParams({ part: "snippet", ...conditions });
  const cacheKey = `${CACHE_PREFIX}${params}`;
  const cached = readCache<T>(cacheKey);
  if (cached) return cached;

  params.set("key", apiKey);
  const response = await fetch(
    `https://www.googleapis.com/youtube/v3/search?${params}`,
  );
  if (!response.ok) {
    const errorData = await response.json().catch(() => null);
    const errorMessage = errorData?.error?.message || `HTTP ${response.status}`;
    throw new Error(`${errorPrefix}: ${errorMessage}`);
  }

  const data: SearchResponse<T> = await response.json();
  writeCache(cacheKey, data);
  return data;
}

export function searchChannelVideos<T>(
  channelId: string,
  pageToken?: string | null,
) {
  return searchYouTube<T>(
    {
      channelId,
      type: "video",
      videoEmbeddable: "true",
      order: "date",
      maxResults: "20",
      ...(pageToken ? { pageToken } : {}),
    },
    "動画の取得に失敗しました",
  );
}
