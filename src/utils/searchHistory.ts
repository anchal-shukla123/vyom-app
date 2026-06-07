import { cacheKeys, cacheStorage } from '@/cache/mmkv';

const MAX_HISTORY_ITEMS = 12;

export function getSearchHistory() {
  try {
    const raw = cacheStorage.getString(cacheKeys.searchHistory);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((item) => typeof item === 'string') : [];
  } catch {
    return [];
  }
}

export function saveSearchTerm(term: string) {
  const normalized = term.trim();
  if (!normalized) return;

  const history = getSearchHistory();
  const next = [normalized, ...history.filter((item) => item.toLowerCase() !== normalized.toLowerCase())]
    .slice(0, MAX_HISTORY_ITEMS);
  cacheStorage.set(cacheKeys.searchHistory, JSON.stringify(next));
}
