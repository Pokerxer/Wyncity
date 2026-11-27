import { foldText } from './catalogue';

const KEY = 'wyn-city:recent-searches';
const LIMIT = 6;
const MAX_LENGTH = 120;

type StorageLike = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

/** null on the server and wherever localStorage throws, such as private mode. */
function browserStorage(): StorageLike | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

const clean = (values: unknown) =>
  Array.isArray(values)
    ? values
        .filter((entry): entry is string => typeof entry === 'string')
        .map(entry => entry.trim().slice(0, MAX_LENGTH))
        .filter(Boolean)
    : [];

export function readRecentSearches(storage = browserStorage()): string[] {
  if (!storage) return [];
  try {
    const parsed: unknown = JSON.parse(storage.getItem(KEY) ?? 'null');
    const seen = new Set<string>();
    return clean(parsed)
      .filter(entry => {
        const key = foldText(entry);
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      })
      .slice(0, LIMIT);
  } catch {
    return [];
  }
}

/** Most recent first. The new term leads, so recents stay fresh. */
export function rememberSearch(value: string, storage = browserStorage()): string[] {
  const trimmed = value.trim().slice(0, MAX_LENGTH);
  const seen = new Set<string>();
  const next = clean([trimmed, ...readRecentSearches(storage)])
    .filter(entry => {
      const key = foldText(entry);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .slice(0, LIMIT);
  if (!storage || !trimmed) return next;
  try {
    storage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* quota exhausted or storage disabled: recents stay in memory only */
  }
  return next;
}

export function clearRecentSearches(storage = browserStorage()) {
  if (!storage) return;
  try {
    storage.removeItem(KEY);
  } catch {
    /* nothing to do */
  }
}
