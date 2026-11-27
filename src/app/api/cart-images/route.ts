import { NextResponse } from 'next/server';
import { loadShop } from '@/lib/drinks';
export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const site = request.headers.get('sec-fetch-site');
  if (site && !['same-origin', 'none'].includes(site))
    return NextResponse.json({ message: 'Request origin is not allowed.' }, { status: 403 });
  const ids = new URL(request.url).searchParams.getAll('id');
  if (!ids.length || ids.length > 50 || ids.some(id => !id || id.length > 100))
    return NextResponse.json({ message: 'Invalid products.' }, { status: 400 });
  try {
    const { offers } = await loadShop();
    const wanted = new Set(ids);
    const images = Object.fromEntries(offers.filter(offer => wanted.has(offer.id) && offer.images[0])
      .map(offer => [offer.id, offer.images[0].url]));
    return NextResponse.json(images, { headers: { 'Cache-Control': 'private, max-age=60' } });
  } catch {
    return NextResponse.json({ message: 'Images are temporarily unavailable.' }, { status: 503 });
  }
}
