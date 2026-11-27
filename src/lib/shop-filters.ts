import type { Offer } from "./types";
import {
  categoryLabel,
  filterOffers,
  startingPrice,
  purchaseOption,
  type CatalogueSort,
} from "./catalogue";
export type ShopFilters = {
  categories: string[];
  origins: string[];
  flavors: string[];
  sizes: string[];
  minPrice: number | null;
  maxPrice: number | null;
  abv: { min: number; max: number } | null;
  inStock: boolean;
};
export const emptyFilters = (): ShopFilters => ({
  categories: [],
  origins: [],
  flavors: [],
  sizes: [],
  minPrice: null,
  maxPrice: null,
  abv: null,
  inStock: false,
});
export function filterShop(
  offers: Offer[],
  filters: ShopFilters,
  search = "",
  sort: CatalogueSort = "recommended",
) {
  return filterOffers(offers, {
    category: "all",
    search,
    sort,
    inStock: filters.inStock,
  }).filter((offer) => {
    const optionFiltered = filters.sizes.length > 0 || filters.minPrice != null || filters.maxPrice != null;
    const variants = offer.requiresVariant && offer.variants.length ? offer.variants : [undefined];
    const matchesOption = !optionFiltered || variants.some((variant) => {
      const option = purchaseOption(offer, variant);
      const price = variant ? option.price : startingPrice(offer);
      return (!filters.sizes.length || (variant != null && filters.sizes.includes(variant.label))) &&
        (!filters.inStock || option.available) &&
        (filters.minPrice == null || (price != null && price > 0 && price >= filters.minPrice)) &&
        (filters.maxPrice == null || (price != null && price > 0 && price <= filters.maxPrice));
    });
    return (
      (!filters.categories.length ||
        filters.categories.includes(offer.beverageType)) &&
      (!filters.origins.length || filters.origins.includes(offer.origin)) &&
      (!filters.flavors.length ||
        filters.flavors.some((value) => offer.flavorNotes?.includes(value))) &&
      matchesOption &&
      (!filters.abv ||
        (offer.abv >= filters.abv.min && offer.abv <= filters.abv.max))
    );
  });
}
export function filterOptions(offers: Offer[]) {
  const count = (values: (offer: Offer) => string[]) => {
    const counts = new Map<string, number>();
    offers.forEach((offer) =>
      [...new Set(values(offer))]
        .filter(Boolean)
        .forEach((value) => counts.set(value, (counts.get(value) || 0) + 1)),
    );
    return [...counts]
      .map(([value, count]) => ({ value, count }))
      .sort((a, b) => a.value.localeCompare(b.value));
  };
  const prices = offers.flatMap(offer => offer.requiresVariant && offer.variants.length
    ? offer.variants.map(variant => purchaseOption(offer, variant).price)
    : [startingPrice(offer)]).filter((price): price is number => price != null && price > 0 && Number.isFinite(price));
  return {
    categories: count((o) => [o.beverageType]),
    origins: count((o) => [o.origin]),
    flavors: count((o) => o.flavorNotes || []),
    sizes: count((o) => o.variants.map((v) => v.label)),
    maxPrice: Math.max(0, ...prices),
  };
}
export function pricePresets(max: number) {
  return [
    { label: "Under ₦5k", min: 0, max: 5000 },
    { label: "₦5k–₦10k", min: 5000, max: 10000 },
    { label: "₦10k–₦20k", min: 10000, max: 20000 },
    { label: "₦20k–₦50k", min: 20000, max: 50000 },
    { label: "₦50k–₦200k", min: 50000, max: 200000 },
    { label: "₦200k+", min: 200000, max },
  ]
    .filter((p) => p.min < max)
    .map((p) => ({ ...p, max: Math.min(p.max, max) }));
}
export type FilterChip = {
  key: string;
  label: string;
  remove: () => ShopFilters;
};
export function filtersEqual(a: ShopFilters, b: ShopFilters) {
  const list = (values: string[]) => [...values].sort().join("|");
  return (
    list(a.categories) === list(b.categories) &&
    list(a.origins) === list(b.origins) &&
    list(a.flavors) === list(b.flavors) &&
    list(a.sizes) === list(b.sizes) &&
    a.minPrice === b.minPrice &&
    a.maxPrice === b.maxPrice &&
    a.abv?.min === b.abv?.min &&
    a.abv?.max === b.abv?.max &&
    a.inStock === b.inStock
  );
}
export function filterChips(filters: ShopFilters): FilterChip[] {
  const chips: FilterChip[] = [];
  for (const key of ["categories", "origins", "flavors", "sizes"] as const)
    filters[key].forEach((value) =>
      chips.push({
        key: `${key}:${value}`,
        label: categoryLabel(value),
        remove: () => ({
          ...filters,
          [key]: filters[key].filter((item) => item !== value),
        }),
      }),
    );
  if (filters.minPrice != null || filters.maxPrice != null)
    chips.push({
      key: "price",
      label: `₦${(filters.minPrice || 0).toLocaleString()} – ${filters.maxPrice == null ? "Any" : "₦" + filters.maxPrice.toLocaleString()}`,
      remove: () => ({ ...filters, minPrice: null, maxPrice: null }),
    });
  if (filters.abv)
    chips.push({
      key: "abv",
      label: `${filters.abv.min}–${filters.abv.max}% ABV`,
      remove: () => ({ ...filters, abv: null }),
    });
  if (filters.inStock)
    chips.push({
      key: "stock",
      label: "In stock",
      remove: () => ({ ...filters, inStock: false }),
    });
  return chips;
}

export type FacetKey = 'categories' | 'origins' | 'flavors' | 'sizes';
export function contextualOptions(offers: Offer[], filters: ShopFilters, search: string) {
  const all = filterOptions(offers);
  const result = { ...all };
  for (const key of ['categories', 'origins', 'flavors', 'sizes'] as const) {
    result[key] = all[key].map(option => ({ ...option,
      count: filterShop(offers, { ...filters, [key]: [option.value] }, search).length,
    }));
  }
  return result;
}
