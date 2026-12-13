const CHANGE_EVENT = "youtube-viewer-storage-change";

export function readStoredList<T>(key: string): T[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(key) ?? "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.error(`Failed to load ${key} from localStorage:`, error);
    return [];
  }
}

// 同じページ内の他のコンポーネントにも変更を知らせる
// （標準のstorageイベントは別タブにしか届かないため）
export function writeStoredList<T>(key: string, items: T[]) {
  try {
    localStorage.setItem(key, JSON.stringify(items));
    window.dispatchEvent(new CustomEvent(CHANGE_EVENT, { detail: key }));
  } catch (error) {
    console.error(`Failed to save ${key} to localStorage:`, error);
  }
}

export function subscribeStoredList(key: string, onChange: () => void) {
  const handleChange = (e: Event) => {
    if ((e as CustomEvent<string>).detail === key) onChange();
  };
  const handleStorage = (e: StorageEvent) => {
    if (e.key === key || e.key === null) onChange();
  };
  window.addEventListener(CHANGE_EVENT, handleChange);
  window.addEventListener("storage", handleStorage);
  return () => {
    window.removeEventListener(CHANGE_EVENT, handleChange);
    window.removeEventListener("storage", handleStorage);
  };
}
