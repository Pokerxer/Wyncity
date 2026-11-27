import { z } from 'zod';
export const attemptKey = 'wyn-city-checkout-attempt-v1';
const attemptSchema = z
  .object({
    version: z.literal(1),
    id: z.string().uuid(),
    fingerprint: z.string().regex(/^[a-f0-9]{64}$/),
    items: z
      .array(
        z
          .object({
            subProductId: z.string().regex(/^[a-f0-9]{24}$/i),
            sizeId: z
              .string()
              .regex(/^[a-f0-9]{24}$/i)
              .optional(),
            quantity: z.number().int().min(1).max(1000),
          })
          .strict(),
      )
      .min(1)
      .max(50),
    checkoutId: z
      .string()
      .regex(/^[a-f0-9]{64}$/)
      .optional(),
  })
  .strict();
export type CheckoutAttempt = z.infer<typeof attemptSchema>;
export function readAttempt(value: string | null): CheckoutAttempt | null {
  try {
    const result = attemptSchema.safeParse(JSON.parse(value || 'null'));
    return result.success ? result.data : null;
  } catch {
    return null;
  }
}
export function paymentUrl(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' &&
      url.hostname === 'checkout.paystack.com' &&
      !url.username &&
      !url.password &&
      !url.port
      ? url.href
      : null;
  } catch {
    return null;
  }
}
export async function fingerprint(value: unknown) {
  const hash = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(JSON.stringify(value)),
  );
  return Array.from(new Uint8Array(hash), (byte) =>
    byte.toString(16).padStart(2, '0'),
  ).join('');
}
export async function checkoutLock<T>(work: () => Promise<T>): Promise<T> {
  return navigator.locks
    ? navigator.locks.request('wyn-city-checkout', work)
    : work();
}
