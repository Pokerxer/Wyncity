import { emptyFilters, type ShopFilters } from "./shop-filters";
import type { CatalogueSort } from "./catalogue";

export type ShopUrlState = {
  filters: ShopFilters;
  search: string;
  sort: CatalogueSort;
};

export const defaultShopState = (): ShopUrlState => ({
  filters: emptyFilters(),
  search: "",
  sort: "recommended",
});

export const shopStateDefaults = (state: ShopUrlState) =>
  state.filters.categories.length === 0 &&
  state.filters.origins.length === 0 &&
  state.filters.flavors.length === 0 &&
  state.filters.sizes.length === 0 &&
  state.filters.minPrice === null &&
  state.filters.maxPrice === null &&
  state.filters.abv === null &&
  !state.filters.inStock &&
  !state.search &&
  state.sort === "recommended";

const SORTS: readonly CatalogueSort[] = [
  "recommended",
  "price-low",
  "price-high",
  "name",
];
const LIST_KEYS = ["categories", "origins", "flavors", "sizes"] as const;
const SEARCH_KEY = "q";
const SORT_KEY = "sort";
const IN_STOCK_KEY = "stock";
const MAX_SEARCH = 120;
const MAX_VALUES = 24;
const MAX_VALUE_LENGTH = 80;

export type ShopSearchParams =
  | URLSearchParams
  | Record<string, string | string[] | undefined>
  | string;

function readAll(source: ShopSearchParams, key: string): string[] {
  if (source instanceof URLSearchParams) return source.getAll(key);
  if (typeof source === "string") return new URLSearchParams(source).getAll(key);
  const value = source[key];
  return Array.isArray(value) ? value : value == null ? [] : [value];
}

function readOne(source: ShopSearchParams, key: string): string {
  return readAll(source, key)[0] ?? "";
}

function cleanValue(value: string): string {
  return value.trim().slice(0, MAX_VALUE_LENGTH);
}

const cleanSearch = (value: string) => value.trim().slice(0, MAX_SEARCH);

function cleanList(source: ShopSearchParams, key: string): string[] {
  const seen: string[] = [];
  for (const raw of readAll(source, key).slice(0, MAX_VALUES)) {
    const value = cleanValue(raw);
    if (value && !seen.includes(value)) seen.push(value);
  }
  return seen;
}

function readAmount(source: ShopSearchParams, key: string): number | null {
  const raw = readOne(source, key).trim();
  if (!raw) return null;
  const value = Number(raw);
  return Number.isFinite(value) && value >= 0 ? value : null;
}

function readAbv(source: ShopSearchParams): ShopFilters["abv"] {
  const value = readOne(source, "abv");
  const match = /^(\d+(?:\.\d+)?)-(\d+(?:\.\d+)?)$/.exec(value.trim());
  if (!match) return null;
  return { min: Number(match[1]), max: Number(match[2]) };
}

export function parseShopState(source: ShopSearchParams): ShopUrlState {
  const filters: ShopFilters = {
    categories: cleanList(source, "type"),
    origins: cleanList(source, "origin"),
    flavors: cleanList(source, "flavor"),
    sizes: cleanList(source, "size"),
    minPrice: readAmount(source, "min"),
    maxPrice: readAmount(source, "max"),
    abv: readAbv(source),
    inStock: readOne(source, IN_STOCK_KEY) === "1",
  };
  const sort = readOne(source, SORT_KEY) as CatalogueSort;
  return {
    filters,
    search: cleanSearch(readOne(source, SEARCH_KEY)),
    sort: SORTS.includes(sort) ? sort : "recommended",
  };
}

export function shopQuery(state: ShopUrlState): string {
  const params = new URLSearchParams();
  const add = (key: string, values: readonly string[]) =>
    values.forEach((value) => params.append(key, value));
  const { filters, search, sort } = state;
  add("type", filters.categories);
  add("origin", filters.origins);
  add("flavor", filters.flavors);
  add("size", filters.sizes);
  if (filters.minPrice != null) params.set("min", String(filters.minPrice));
  if (filters.maxPrice != null) params.set("max", String(filters.maxPrice));
  if (filters.abv) params.set("abv", `${filters.abv.min}-${filters.abv.max}`);
  if (filters.inStock) params.set(IN_STOCK_KEY, "1");
  const query = cleanSearch(search);
  if (query) params.set(SEARCH_KEY, query);
  if (sort !== "recommended") params.set(SORT_KEY, sort);
  return params.toString();
}