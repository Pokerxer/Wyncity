import { deliveryFixture } from './delivery-api.mjs';
import { checkoutFixture } from './checkout-api.mjs';
import { authFixture } from './auth-api.mjs';
import { createServer } from 'node:http';
const origin = 'http://127.0.0.1:3004';
let failProducts = false;
let detailDelay = 0, catalogueDelay = 0, failDetail = false, malformedDetail = false, priceDelta = 0;
let listRequests = 0, detailRequests = 0;
const priced = offer => ({ ...offer, sellingPrice: offer.sellingPrice == null ? null : offer.sellingPrice + priceDelta,
  variants: offer.variants.map(variant => ({ ...variant, sellingPrice: variant.sellingPrice + priceDelta })) });
const offers = Array.from({ length: 26 }, (_, index) => ({
  id: String(index + 1).padStart(24, '0'), name: index === 0 ? 'Château Rosé' : index === 1 ? 'Unavailable Spirit' : `Live Bottle ${String(index + 1).padStart(2, '0')}`,
  shortDescription: 'Berry notes for the table.', beverageType: index === 1 ? 'spirit' : 'wine', origin: 'France', abv: 12, alcoholic: true,
  sellingPrice: 1000 + index * 100, baseSellingPrice: null, availableStock: 8, availability: index !== 1, requiresVariant: true,
  images: [{ url: `${origin}/bottle.svg`, alt: 'Live bottle artwork' }],
  variants: index === 1 ? [] : index === 0 ? [
    { id: 'empty', label: '50cl', sellingPrice: 900, availableStock: 0, maxOrderQuantity: 10 },
    { id: 'ready', label: '75cl', sellingPrice: 1000, availableStock: 8, maxOrderQuantity: 2 },
  ] : [{ id: index === 25 ? 'a'.repeat(24) : `size-${index}`, label: '75cl', sellingPrice: 1000 + index * 100, availableStock: 8, maxOrderQuantity: 8 }],
}));
createServer(async (request, response) => {
  const url = new URL(request.url, origin);
  if (await deliveryFixture(request, response, url)) return;
  if (await checkoutFixture(request, response, url)) return;
  if (await authFixture(request, response, url)) return;
  if (url.pathname === '/test/controls') {
    if (url.searchParams.has('reset')) { detailDelay = 0; catalogueDelay = 0; failDetail = false; malformedDetail = false; priceDelta = 0; }
    for (const name of ['detailDelay', 'catalogueDelay', 'priceDelta']) if (url.searchParams.has(name)) {
      const value = Math.max(0, Number(url.searchParams.get(name)) || 0);
      if (name === 'detailDelay') detailDelay = value;
      if (name === 'catalogueDelay') catalogueDelay = value;
      if (name === 'priceDelta') priceDelta = value;
    }
    if (url.searchParams.has('failDetail')) failDetail = url.searchParams.get('failDetail') === '1';
    if (url.searchParams.has('malformedDetail')) malformedDetail = url.searchParams.get('malformedDetail') === '1';
    response.setHeader('Content-Type', 'application/json');
    response.end(JSON.stringify({ listRequests, detailRequests })); return;
  }
  if (url.pathname === '/test/fail-products') { failProducts = url.searchParams.get('enabled') === '1'; response.end('ok'); return; }
  if (url.pathname === '/api/integrations/v1/store' || url.pathname === '/api/integrations/v1/products') {
    if (request.headers.authorization !== 'Bearer banner-test-key') { response.writeHead(401).end(); return; }
    response.setHeader('Content-Type', 'application/json');
    if (url.pathname.endsWith('/store')) { response.end(JSON.stringify({ success: true, data: { name: 'Wyn City', slug: 'wyncity' } })); return; }
    listRequests++;
    if (catalogueDelay) await new Promise(resolve => setTimeout(resolve, catalogueDelay));
    if (failProducts) { response.writeHead(503).end(JSON.stringify({ success: false })); return; }
    const page = Number(url.searchParams.get('page') || 1), limit = 8;
    response.end(JSON.stringify({ success: true, data: offers.slice((page - 1) * limit, page * limit).map(priced), pagination: { page, limit, total: offers.length, totalPages: Math.ceil(offers.length / limit) } })); return;
  }
  if (url.pathname.startsWith('/api/integrations/v1/products/')) {
    if (request.headers.authorization !== 'Bearer banner-test-key') { response.writeHead(401).end(); return; }
    response.setHeader('Content-Type', 'application/json');
    detailRequests++;
    if (detailDelay) await new Promise(resolve => setTimeout(resolve, detailDelay));
    if (failDetail) { response.writeHead(503).end(JSON.stringify({ success: false })); return; }
    if (malformedDetail) { response.end(JSON.stringify({ success: true, data: { id: 'invalid' } })); return; }
    const found = offers.find(item => item.id === url.pathname.split('/').pop());
    const offer = found ? priced(found) : null;
    response.writeHead(offer ? 200 : 404).end(JSON.stringify({ success: !!offer, data: offer ? { ...offer, images: [...offer.images, { url: `${origin}/bottle.svg?view=2`, alt: 'Second bottle view' }], description: 'A detailed bottle description.' } : null })); return;
  }
  if (url.pathname === '/bottle.svg') {
    response.setHeader('Content-Type', 'image/svg+xml');
    response.end('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 330"><path fill="#800020" d="M66 13h28v85c0 19 32 31 32 60v144c0 12-9 18-18 18H52c-9 0-18-6-18-18V158c0-29 32-41 32-60Z"/><rect x="34" y="185" width="92" height="82" fill="#f3e6d5"/><text x="80" y="230" text-anchor="middle" fill="#800020">WYN CITY</text></svg>'); return;
  }
  if (request.url === '/api/integrations/v1/banners') {
    if (request.headers.authorization !== 'Bearer banner-test-key') {
      response.writeHead(401).end();
      return;
    }
    response.setHeader('Content-Type', 'application/json');
    response.end(JSON.stringify({ success: true, data: [{
      id: 'hero-test', title: 'Good company.\nGreat bottles.',
      subtitle: 'THE WYN CITY COLLECTION', description: 'Discover a bottle for your next good moment.',
      placement: 'home_hero', displayOrder: 0, imageFit: 'contain',
      image: { url: `${origin}/desktop.svg`, alt: 'Featured Wyn City bottles' },
      mobileImage: { url: `${origin}/mobile.svg`, alt: 'Featured Wyn City bottles on mobile' },
      ctaText: 'Explore the collection', ctaLink: '/#collection', imageClickable: true,
      deviceTargeting: { desktop: true, mobile: true, tablet: true },
    }, {
      id: 'shop-first', title: 'Shop collection', placement: 'shop', displayOrder: 0,
      imageFit: 'contain', image: { url: `${origin}/desktop.svg`, alt: 'Featured shop bottles' },
      mobileImage: { url: `${origin}/mobile.svg`, alt: 'Featured shop bottles on mobile' },
      ctaLink: '/shop?type=wine', ctaText: 'Shop wine',
    }, {
      id: 'shop-second', title: 'Shop second collection', placement: 'shop', displayOrder: 1,
      imageFit: 'contain', image: { url: `${origin}/second.svg`, alt: 'Second shop banner' }, ctaLink: '/shop?type=spirit',
    }, {
      id: 'hero-second', title: 'Second banner', placement: 'home_hero', displayOrder: 1,
      imageFit: 'contain', image: { url: `${origin}/second.svg`, alt: 'Second collection banner' },
      ctaLink: '/checkout', imageClickable: false,
    }] }));
    return;
  }
  if (request.url === '/desktop.svg' || request.url === '/mobile.svg' || request.url === '/second.svg') {
    response.setHeader('Content-Type', 'image/svg+xml');
    const mobile = request.url === '/mobile.svg';
    response.end(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${mobile ? '800 600' : '1600 700'}"><rect width="100%" height="100%" fill="#800020"/><circle cx="${mobile ? 400 : 800}" cy="${mobile ? 300 : 350}" r="180" fill="#d45060"/><text x="50%" y="52%" text-anchor="middle" font-size="70" font-family="Georgia" fill="#fff9f2">WYN CITY</text></svg>`);
    return;
  }
  response.writeHead(request.url === '/health' ? 200 : 404).end();
}).listen(3004, '127.0.0.1');
