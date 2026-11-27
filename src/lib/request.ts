import { z } from 'zod';
import { coordinateSchema } from './delivery-location';
export const orderInput = z
  .object({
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
    shippingMethod: z.enum(['standard', 'pickup']),
    shipping: z
      .object({
        address: z.string().trim().min(1).max(300),
        city: z.string().trim().min(1).max(100),
        state: z.string().trim().min(1).max(100),
        country: z.literal('Nigeria'),
        lga: z.string().trim().min(1).max(100).optional(),
        postalCode: z.string().trim().max(20).optional(),
        coordinates: coordinateSchema.optional(),
      })
      .strict()
      .optional(),
    ageVerified: z.boolean(),
    customer: z
      .object({
        firstName: z.string().trim().min(1).max(80),
        lastName: z.string().trim().min(1).max(80),
        email: z.string().trim().email().max(254),
        phone: z
          .string()
          .trim()
          .min(7)
          .max(30)
          .regex(/^\+?[0-9 ()-]+$/)
          .refine(
            (value) => value.replace(/\D/g, '').length >= 7,
            'Enter a valid phone number.',
          ),
      })
      .strict()
      .optional(),
    attempt: z.string().uuid().optional(),
  })
  .strict()
  .superRefine((value, ctx) => {
    if (value.shippingMethod === 'standard' && !value.shipping)
      ctx.addIssue({
        code: 'custom',
        path: ['shipping'],
        message: 'A delivery address is required.',
      });
  });
export function sameOrigin(request: Request, site: string) {
  return request.headers.get('origin') === new URL(site).origin;
}
