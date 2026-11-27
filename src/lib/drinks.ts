import 'server-only';
import { cache } from 'react';
import type { Offer } from './types';
import { demoOffers } from './demo';
import { selectHeroBanners, selectShopBanners } from './banners';
import { productDetailSchema, loadCataloguePages } from './catalogue-api';
import { relatedOffers } from './catalogue';
export const isDemo = () => process.env.STOREFRONT_MODE !== 'live';
export class ApiError extends Error {
  constructor(
    message: string,
    public status = 502,
  ) {
    super(message);
  }
}
export async function drinks<T>(
  path: string,
  options: {
    method?: string;
    body?: unknown;
    attempt?: string;
    customerToken?: string;
  } = {},
): Promise<T> {
  if (isDemo())
    throw new ApiError('Payments are disabled in design preview.', 409);
  return (await requestDrinks(path, options)).data as T;
}

async function requestDrinks(
  path: string,
  options: {
    method?: string;
    body?: unknown;
    attempt?: string;
    customerToken?: string;
    advisory?: boolean;
  } = {},
): Promise<{ data: unknown; pagination?: unknown }> {
  const base = process.env.DRINKSHARBOUR_API_URL?.replace(/\/$/, '');
  const key = process.env.DRINKSHARBOUR_API_KEY;
  if (!base || !key)
    throw new ApiError('The store connection has not been configured.', 503);
  let response: Response;
  try {
    response = await fetch(base + path, {
      method: options.method || 'GET',
      cache: options.advisory ? 'force-cache' : 'no-store',
      ...(options.advisory ? { next: { revalidate: 60 } } : {}),
      signal: AbortSignal.timeout(20000),
      headers: {
        Authorization: `Bearer ${key}`,
        'Content-Type': 'application/json',
        ...(options.attempt ? { 'Idempotency-Key': options.attempt } : {}),
        ...(options.customerToken
          ? { 'X-Customer-Token': options.customerToken }
          : {}),
      },
      ...(options.body ? { body: JSON.stringify(options.body) } : {}),
    });
  } catch {
    throw new ApiError(
      'The store is temporarily unavailable. Please try again.',
      503,
    );
  }
  const result = await response.json().catch(() => null);
  if (!response.ok || !result?.success)
    throw new ApiError(
      response.status < 500
        ? result?.message || 'Unable to process this request.'
        : 'The store is temporarily unavailable.',
      response.status || 502,
    );
  return result;
}
async function loadPublishedBanners() {
  if (isDemo() && !process.env.DRINKSHARBOUR_API_KEY) return [];
  return (await requestDrinks('/banners')).data;
}
export async function loadHomeBanners() {
  return selectHeroBanners(await loadPublishedBanners());
}
export async function loadShopBanners() {
  return selectShopBanners(await loadPublishedBanners());
}

export async function loadShop() {
  return {
    offers: isDemo()
      ? demoOffers
      : await loadCataloguePages((page) =>
          requestDrinks(`/products?limit=100&page=${page}`),
        ),
    demo: isDemo(),
  };
}
export async function loadOffer(id: string) {
  if (isDemo()) return demoOffers.find((offer) => offer.id === id) || null;
  try {
    return productDetailSchema.parse(
      await drinks<unknown>(`/products/${encodeURIComponent(id)}`),
    );
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}
/** Short-lived catalogue cache is for ranking suggestions only. Normal shop,
 * offer, cart and checkout reads keep no-store. React cache deduplicates the walk
 * within a render; Next's authenticated fetch keys isolate tenant credentials. */
export const loadSuggestionCatalogue = cache(
  async (): Promise<Offer[]> =>
    isDemo()
      ? demoOffers
      : loadCataloguePages((page) =>
          requestDrinks(`/products?limit=100&page=${page}`, { advisory: true }),
        ),
);

/** Suggestions never reject or fall back from live to demo. Re-read each ranked
 * offer without caching, so cached advisory metadata cannot display stale prices
 * or stock. A failed item is omitted rather than replaced by a stale offer. */
export async function loadRelated(
  offer: Awaited<ReturnType<typeof loadOffer>>,
  limit = 8,
  catalogue?: Promise<Offer[]>,
) {
  if (!offer) return [];
  try {
    const candidates = relatedOffers(
      offer,
      await (catalogue ?? loadSuggestionCatalogue()),
      limit,
    );
    if (isDemo()) return candidates;
    const fresh = await Promise.all(
      candidates.map((candidate) => loadOffer(candidate.id).catch(() => null)),
    );
    return fresh.filter((item): item is Offer => item !== null);
  } catch {
    return [];
  }
}
