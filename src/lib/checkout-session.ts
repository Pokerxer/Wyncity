import { createHmac, timingSafeEqual } from 'node:crypto';
export function signCheckout(
  id: string,
  secret: string,
  now = Math.floor(Date.now() / 1000),
  attempt?: string,
  binding?: string,
) {
  const payload = Buffer.from(
    JSON.stringify({ id, attempt, binding, exp: now + 86400 * 7 }),
  ).toString('base64url');
  return (
    payload +
    '.' +
    createHmac('sha256', secret).update(payload).digest('base64url')
  );
}
export function readCheckoutDetails(
  value: string | undefined,
  secret: string,
  now = Math.floor(Date.now() / 1000),
): { id: string; attempt?: string; binding?: string } | null {
  if (!value) return null;
  const [payload, signature, extra] = value.split('.');
  if (!payload || !signature || extra) return null;
  const expected = createHmac('sha256', secret)
    .update(payload)
    .digest('base64url');
  if (
    Buffer.byteLength(signature) !== Buffer.byteLength(expected) ||
    !timingSafeEqual(Buffer.from(signature), Buffer.from(expected))
  )
    return null;
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString());
    return /^[a-f0-9]{64}$/.test(data.id) &&
      Number.isFinite(data.exp) &&
      data.exp > now
      ? {
          id: data.id,
          attempt: typeof data.attempt === 'string' ? data.attempt : undefined,
          ...(typeof data.binding === 'string'
            ? { binding: data.binding }
            : {}),
        }
      : null;
  } catch {
    return null;
  }
}

export function readCheckout(
  value: string | undefined,
  secret: string,
  now = Math.floor(Date.now() / 1000),
) {
  return readCheckoutDetails(value, secret, now)?.id ?? null;
}

/** Opaque customer and issuing-key identity; never store the private key in a cookie. */
export function checkoutBinding(
  customerId: string,
  tenantId: string,
  storeKey: string,
) {
  return createHmac('sha256', storeKey)
    .update(JSON.stringify([tenantId, customerId]))
    .digest('hex');
}
export function checkoutBelongsTo(
  saved: { binding?: string },
  binding?: string,
) {
  return (
    typeof binding === 'string' &&
    /^[a-f0-9]{64}$/.test(binding) &&
    saved.binding === binding
  );
}
