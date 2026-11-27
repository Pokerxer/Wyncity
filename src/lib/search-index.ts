import { foldText } from './catalogue';

export type SearchProduct = { name: string; origin: string; type: string; flavors: string[]; sizes: string[]; imageUrl?: string };
export type SearchIndex = { names: string[]; types: string[]; products?: SearchProduct[] };
export type SuggestionKind = 'bottle' | 'type';
export type Suggestion = { value: string; kind: SuggestionKind };
export type SuggestionRow = { value: string; kind: SuggestionKind | 'recent'; product?: SearchProduct };

export const emptyIndex: SearchIndex = { names: [], types: [] };

export const suggestionLabel: Record<SuggestionKind, string> = {
  bottle: 'Bottle',
  type: 'Drink type',
};

/** 0 = starts with, 1 = a word starts with, 2 = appears anywhere, -1 = no match. */
const rank = (value: string, needle: string) => {
  if (value.startsWith(needle)) return 0;
  if (value.split(' ').some(part => part.startsWith(needle))) return 1;
  return value.includes(needle) ? 2 : -1;
};

/**
 * Suggests from names, drink types and optional product metadata. Prices, stock and availability are
 * deliberately absent: the server owns those, and a suggestion is a hint, not
 * an offer. An empty query yields nothing so the console can show recents.
 */
export function suggest(index: SearchIndex, query: string, limit = 7): Suggestion[] {
  const needle = foldText(query.trim());
  if (!needle) return [];
  const rows: { value: string; kind: SuggestionKind; rank: number }[] = [];
  const collect = (values: string[], kind: SuggestionKind) => {
    for (const value of values) {
      let score = rank(foldText(value), needle);
      const product = kind === 'bottle' ? index.products?.find(item => item.name === value) : undefined;
      const searchable = foldText([value, product?.origin, product?.type, ...(product?.flavors || []), ...(product?.sizes || [])].join(' ').replaceAll('_', ' '));
      if (score < 0 && needle.split(/\s+/).every(word => searchable.includes(word))) score = 3;
      if (score >= 0) rows.push({ value, kind, rank: score });
    }
  };
  collect(index.names, 'bottle');
  collect(index.types, 'type');
  const seen = new Set<string>();
  return rows
    .sort(
      (a, b) =>
        a.rank - b.rank ||
        // Bottles before drink types at equal quality, so a specific match wins.
        (a.kind === b.kind ? 0 : a.kind === 'bottle' ? -1 : 1) ||
        a.value.localeCompare(b.value),
    )
    .filter(row => {
      const key = foldText(row.value);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .slice(0, Math.max(0, limit))
    .map(({ value, kind }) => ({ value, kind }));
}

/** Suggestions while typing, otherwise recent searches. Never both at once. */
export function suggestionRows(
  index: SearchIndex,
  query: string,
  recent: string[],
  limit = 7,
): SuggestionRow[] {
  const matches = suggest(index, query, limit);
  if (matches.length) return matches.map(row => {
    const product = row.kind === 'bottle' ? index.products?.find(item => item.name === row.value) : undefined;
    return product ? { ...row, product } : row;
  });
  if (query.trim()) return [];
  return recent.slice(0, limit).map(value => ({ value, kind: 'recent' as const }));
}
