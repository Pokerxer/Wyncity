import { NextResponse } from 'next/server';
import { loadSuggestionCatalogue } from '@/lib/drinks';
import { categoryLabel } from '@/lib/catalogue';

const unique = (values: string[]) =>
  [...new Set(values.map(value => value.trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b));

/**
 * Guards a read-only GET. `sameOrigin` from route-utils compares the Origin
 * header, which browsers send on POST but not on a same-origin GET, so that
 * helper would reject the search console's own fetch. Sec-Fetch-Site is sent
 * on every browser request, and a cross-site read is blocked here; no CORS
 * headers are set either, so a cross-origin caller cannot read the body.
 */
function readableByBrowser(request: Request) {
  const site = request.headers.get('sec-fetch-site');
  return site === null || site === 'same-origin' || site === 'none';
}

/**
 * Backs the search console's typeahead with product names and public metadata. No
 * prices, stock or availability leave the server: suggestions are hints, and
 * the catalogue remains the sole authority for what something costs.
 */
export async function GET(request: Request) {
  if (!readableByBrowser(request)) {
    return NextResponse.json({ message: 'Request origin is not allowed.' }, { status: 403 });
  }
  try {
    const offers = await loadSuggestionCatalogue();
    return NextResponse.json(
      {
        names: unique(offers.map(offer => offer.name)),
        types: unique(offers.map(offer => categoryLabel(offer.beverageType))),
        products: offers.map(offer => ({ name: offer.name, origin: offer.origin, type: categoryLabel(offer.beverageType), flavors: offer.flavorNotes || [], sizes: offer.variants.map(size => size.label), imageUrl: offer.images[0]?.url })),
      },
      { headers: { 'Cache-Control': 'private, max-age=60' } },
    );
  } catch { return NextResponse.json({ message: 'Suggestions are temporarily unavailable.' }, { status: 503, headers: { 'Cache-Control': 'no-store' } }); }
}
