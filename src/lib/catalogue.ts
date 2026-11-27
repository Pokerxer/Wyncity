import type { Offer, Variant } from './types';
export type CatalogueSort = 'recommended' | 'price-low' | 'price-high' | 'name';
export const categoryLabel = (value: string) => value.replace(/_/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());
/** Shared by server-side filtering and the search console's typeahead so both fold identically. */
export const foldText = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

export function purchaseOption(offer: Offer, variant?: Variant) {
  const price = variant?.sellingPrice ?? (offer.requiresVariant ? null : offer.baseSellingPrice ?? offer.sellingPrice);
  const stock = Math.max(0, Math.floor(variant?.availableStock ?? offer.availableStock));
  const maximum = Math.max(0, Math.floor(Math.min(1000, stock, variant?.maxOrderQuantity ?? 1000)));
  const available = offer.availability && price != null && Number.isFinite(price) && price > 0 && maximum > 0 && (!offer.requiresVariant || !!variant);
  return { price, stock, maximum, available };
}
export function defaultVariant(offer: Offer) {
  if (!offer.requiresVariant) return undefined;
  return offer.variants.find((variant) => purchaseOption(offer, variant).available) ?? offer.variants[0];
}
export function availableOffer(offer: Offer) {
  return offer.requiresVariant ? offer.variants.some((variant) => purchaseOption(offer, variant).available) : purchaseOption(offer).available;
}
export function startingPrice(offer: Offer): number | null {
  const options = offer.requiresVariant ? offer.variants.map((variant) => purchaseOption(offer, variant)) : [purchaseOption(offer)];
  const available = options.filter((option) => option.available);
  const prices = (available.length ? available : options).map((option) => option.price).filter((price): price is number => price != null && price > 0 && Number.isFinite(price));
  if (prices.length) return Math.min(...prices);
  // The API may omit sizes for an unavailable bottle while retaining its
  // catalogue price. Displaying that price must not create a purchase option.
  return [offer.baseSellingPrice, offer.sellingPrice].find((price): price is number =>
    price != null && Number.isFinite(price) && price > 0) ?? null;
}
/** Signed distance between two ABV values, so spirits sit nearer spirits. */
function abvGap(a: number, b: number) {
  return Math.abs(a - b);
}

/** Ranks catalogue bottles against one product so a detail page can suggest siblings.
    Every score comes from a field the REST contract actually returns; nothing about
    a candidate is invented. Similarity is deliberately ordered so drink type
    dominates, then origin, then overlapping flavour notes, then strength and a
    shared size. Purchasability outranks similarity, and ties fall back to the
    catalogue order so results stay stable between requests. */
export function relatedOffers(offer: Offer, catalogue: Offer[], limit = 4) {
  const notes = new Set(offer.flavorNotes || []);
  const sizes = new Set(offer.variants.map(variant => variant.label));
  return catalogue
    .filter(candidate => candidate.id !== offer.id)
    .map(candidate => {
      const sharedNotes = (candidate.flavorNotes || []).filter(note => notes.has(note)).length;
      const sharedSizes = candidate.variants.some(variant => sizes.has(variant.label));
      const affinity = candidate.beverageType === offer.beverageType;
      const sameOrigin = !!candidate.origin && candidate.origin === offer.origin;
      const proximity = !affinity ? 0 : 1 / (1 + abvGap(candidate.abv, offer.abv) / 5);
      // A shared size alone is never enough: almost every bottle is sold in 75cl,
      // so on its own it would surface an unrelated drink as a suggestion.
      const meaningful = affinity || sameOrigin || sharedNotes > 0;
      const score = (affinity ? 40 : 0) +
        (sameOrigin ? 18 : 0) +
        sharedNotes * 6 +
        (affinity ? proximity * 8 : 0) +
        (sharedSizes ? 3 : 0);
      return { candidate, score, meaningful };
    })
    .filter(entry => entry.meaningful && entry.score > 0)
    .sort((a, b) => b.score - a.score || Number(availableOffer(b.candidate)) - Number(availableOffer(a.candidate)))
    .slice(0, limit)
    .map(entry => entry.candidate);
}
export function filterOffers(offers: Offer[], query: { search: string; category: string; inStock: boolean; sort: CatalogueSort }) {
  const words = foldText(query.search.trim()).split(/\s+/).filter(Boolean);
  const selected = offers.filter((offer) => {
    const text = foldText([offer.name, offer.shortDescription, offer.origin, categoryLabel(offer.beverageType), ...(offer.flavorNotes || []).map(categoryLabel), ...offer.variants.map((variant) => variant.label)].join(' '));
    return (query.category === 'all' || offer.beverageType === query.category) && (!query.inStock || availableOffer(offer)) && words.every((word) => text.includes(word));
  });
  return selected.sort((a, b) => {
    if (query.sort === 'name') return a.name.localeCompare(b.name);
    if (query.sort === 'recommended') return Number(availableOffer(b)) - Number(availableOffer(a));
    const first = startingPrice(a), second = startingPrice(b);
    if (first == null) return second == null ? 0 : 1;
    if (second == null) return -1;
    return query.sort === 'price-low' ? first - second : second - first;
  });
}
