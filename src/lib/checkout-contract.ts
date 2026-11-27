import { z } from 'zod';
import { paymentUrl } from './checkout-attempt';
const money = z
  .number()
  .finite()
  .nonnegative()
  .max(Number.MAX_SAFE_INTEGER / 100);
const matches = (a: number, b: number) => Math.abs(a - b) < 0.005;
export const quoteSchema = z
  .object({
    currency: z.literal('NGN'),
    subtotal: money,
    shippingFee: money,
    total: money.positive(),
    items: z
      .array(
        z.object({
          subProductId: z.string().regex(/^[a-f0-9]{24}$/i),
          sizeId: z
            .string()
            .regex(/^[a-f0-9]{24}$/i)
            .nullable(),
          name: z.string().min(1),
          quantity: z.number().int().positive(),
          unitPrice: money.positive(),
          subtotal: money.positive(),
        }),
      )
      .min(1)
      .max(50),
    shipping: z
      .object({
        fee: money.optional(),
        source: z.enum(['google', 'zone', 'pickup']).optional(),
        distanceKm: z.number().finite().nonnegative().optional(),
        deliveryDaysMin: z.number().int().nonnegative().optional(),
        deliveryDaysMax: z.number().int().nonnegative().optional(),
      })
      .optional(),
  })
  .superRefine((quote, ctx) => {
    if (
      (quote.shipping?.fee !== undefined &&
        !matches(quote.shipping.fee, quote.shippingFee)) ||
      !matches(quote.subtotal + quote.shippingFee, quote.total) ||
      !matches(
        quote.items.reduce((sum, item) => sum + item.subtotal, 0),
        quote.subtotal,
      ) ||
      quote.items.some(
        (item) => !matches(item.quantity * item.unitPrice, item.subtotal),
      )
    )
      ctx.addIssue({
        code: 'custom',
        message: 'The store returned inconsistent totals.',
      });
  });
export const checkoutSchema = z
  .object({
    id: z.string().regex(/^[a-f0-9]{64}$/),
    status: z.enum([
      'pending',
      'initializing',
      'ready',
      'uncertain',
      'paid',
      'cancelled',
      'needs_review',
    ]),
    attempt: z.string().uuid().optional(),
    total: money.positive().optional(),
    authorizationUrl: z.string().nullable().optional(),
    orderNumber: z.string().optional(),
    orderStatus: z.string().optional(),
    paymentStatus: z.string().optional(),
  })
  .superRefine((value, ctx) => {
    if (
      (value.authorizationUrl && !paymentUrl(value.authorizationUrl)) ||
      (value.status === 'ready' && !paymentUrl(value.authorizationUrl))
    )
      ctx.addIssue({
        code: 'custom',
        message: 'The payment link could not be validated.',
      });
  });
