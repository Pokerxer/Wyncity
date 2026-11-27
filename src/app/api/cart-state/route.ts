import { NextResponse } from 'next/server';
import { loadOffer } from '@/lib/drinks';
import { purchaseOption } from '@/lib/catalogue';
import type { CartSnapshot } from '@/lib/cart';
export const dynamic = 'force-dynamic';
export async function GET(request: Request) {
  const site = request.headers.get('sec-fetch-site');
  if (site && !['same-origin', 'none'].includes(site)) return NextResponse.json({}, { status: 403 });
  const requested = new URL(request.url).searchParams.getAll('id');
  if (!requested.length || requested.length > 50 || requested.some(id => !id || id.length > 100)) return NextResponse.json({}, { status: 400 });
  const ids = [...new Set(requested)];
  try {
    const snapshot: CartSnapshot = {};
    // Fresh per-product reads avoid walking every catalogue page for one cart.
    // Bound concurrent reads so large restored carts do not overload the API.
    for (let offset = 0; offset < ids.length; offset += 5) {
      const offers = await Promise.all(ids.slice(offset, offset + 5).map(id => loadOffer(id)));
      for (const offer of offers) {
        if (!offer) continue;
        snapshot[offer.id] = {
          imageUrl: offer.images[0]?.url,
          options: (offer.requiresVariant ? offer.variants : [undefined]).map(size => {
            const option = purchaseOption(offer, size);
            return { sizeId: size?.id, label: size?.label || 'Single unit', price: option.price, maximum: option.available ? option.maximum : 0 };
          }),
        };
      }
    }
    return NextResponse.json(snapshot, { headers: { 'Cache-Control': 'no-store' } });
  } catch { return NextResponse.json({}, { status: 503 }); }
}
