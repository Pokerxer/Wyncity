import type { Offer } from './types';
import { availableOffer } from './catalogue';
import { safeCartImage } from './cart';

/** A balanced selection in API order, without claiming sales/popularity data. */
export function homeSelection(offers: Offer[], limit = 10, requireImages = true) {
  const available = offers.filter(offer => availableOffer(offer) && (!requireImages || offer.images.some(image => safeCartImage(image.url))));
  const selected: Offer[] = [];
  const types = new Set<string>();
  for (const offer of available) {
    if (!types.has(offer.beverageType)) { types.add(offer.beverageType); selected.push(offer); }
    if (selected.length >= limit) break;
  }
  for (const offer of available) {
    if (selected.length >= limit) break;
    if (!selected.some(item => item.id === offer.id)) selected.push(offer);
  }
  return selected.slice(0, Math.max(0, limit));
}
export function homeCategories(offers: Offer[]) {
  const categories = new Map<string, { type: string; count: number }>();
  for (const offer of offers) {
    const category = categories.get(offer.beverageType);
    if (category) category.count += 1;
    else categories.set(offer.beverageType, { type: offer.beverageType, count: 1 });
  }
  return [...categories.values()].sort((a, b) => b.count - a.count).map(category => {
    const candidates = offers.filter(offer => offer.beverageType === category.type)
      .sort((a, b) => Number(availableOffer(b)) - Number(availableOffer(a)));
    const images = candidates.flatMap(offer => offer.images.map(image => ({ url: image.url, alt: image.alt || offer.name })))
      .filter(image => safeCartImage(image.url));
    return { ...category, images: [...new Map(images.map(image => [image.url, image])).values()].slice(0, 12) };
  });
}
