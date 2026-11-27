import { createHash } from 'node:crypto';
let state = 'ready',
  quoteDelay = 0,
  malformed = false,
  delta = 0;
const attempts = new Map();
const send = (response, data, status = 200) => {
  response.writeHead(status, { 'Content-Type': 'application/json' }).end(
    JSON.stringify({
      success: status < 400,
      data,
      message: status >= 400 ? data : undefined,
    }),
  );
};
export async function checkoutFixture(request, response, url) {
  if (url.pathname === '/test/checkout') {
    if (url.searchParams.has('reset')) {
      attempts.clear();
      state = 'ready';
      quoteDelay = 0;
      malformed = false;
      delta = 0;
    }
    if (url.searchParams.has('state')) {
      state = url.searchParams.get('state');
      for (const attempt of attempts.values()) attempt.status = state;
    }
    if (url.searchParams.has('delay'))
      quoteDelay = Number(url.searchParams.get('delay'));
    if (url.searchParams.has('malformed'))
      malformed = url.searchParams.get('malformed') === '1';
    if (url.searchParams.has('delta'))
      delta = Number(url.searchParams.get('delta'));
    response
      .writeHead(200, { 'Content-Type': 'application/json' })
      .end(JSON.stringify({ created: attempts.size }));
    return true;
  }
  if (
    !url.pathname.startsWith('/api/integrations/v1/checkout') &&
    !url.pathname.endsWith('/cart/quote')
  )
    return false;
  if (request.headers.authorization !== 'Bearer banner-test-key') {
    send(response, 'Unauthorized', 401);
    return true;
  }
  let body = {};
  if (request.method === 'POST') {
    let raw = '';
    for await (const chunk of request) raw += chunk;
    body = JSON.parse(raw || '{}');
  }
  if (url.pathname.endsWith('/cart/quote')) {
    if (quoteDelay)
      await new Promise((resolve) => setTimeout(resolve, quoteDelay));
    const items = body.items.map((item) => ({
      ...item,
      sizeId: item.sizeId || null,
      name: 'Live Bottle 26',
      unitPrice: 3500 + delta,
      subtotal: (3500 + delta) * item.quantity,
    }));
    items.sort((a, b) =>
      `${a.subProductId}:${a.sizeId}`.localeCompare(
        `${b.subProductId}:${b.sizeId}`,
      ),
    );
    const subtotal = items.reduce((sum, item) => sum + item.subtotal, 0),
      shippingFee = body.shippingMethod === 'pickup' ? 0 : 1500;
    send(response, {
      currency: 'NGN',
      items,
      subtotal,
      shippingFee,
      total: malformed ? 1 : subtotal + shippingFee,
      shipping: { method: body.shippingMethod },
    });
    return true;
  }
  if (url.pathname === '/api/integrations/v1/checkout') {
    const key = request.headers['idempotency-key'];
    if (!attempts.has(key))
      attempts.set(key, {
        id: createHash('sha256').update(key).digest('hex'),
        status: state,
        total:
          body.items.reduce(
            (sum, item) => sum + item.quantity * (3500 + delta),
            0,
          ) + (body.shippingMethod === 'pickup' ? 0 : 1500),
        orderNumber: 'WEB-FIXTURE',
      });
    const row = attempts.get(key);
    send(response, {
      ...row,
      authorizationUrl:
        row.status === 'ready'
          ? 'https://checkout.paystack.com/fixture-payment'
          : null,
    });
    return true;
  }
  const id = url.pathname.split('/')[5];
  const row = [...attempts.values()].find((row) => row.id === id);
  if (!row) {
    send(response, 'Checkout not found', 404);
    return true;
  }
  if (
    url.pathname.endsWith('/cancel') &&
    !['paid', 'needs_review'].includes(row.status)
  )
    row.status = 'cancelled';
  send(response, {
    ...row,
    authorizationUrl:
      row.status === 'ready'
        ? 'https://checkout.paystack.com/fixture-payment'
        : null,
  });
  return true;
}
