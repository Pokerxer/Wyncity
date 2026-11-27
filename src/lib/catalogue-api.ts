import { z } from 'zod';
const money = z.number().finite().nonnegative().nullable();
const variant = z.object({ id: z.string(), label: z.string(), sellingPrice: z.number().finite().nonnegative(), availableStock: z.number().finite().nonnegative(), maxOrderQuantity: z.number().finite().nonnegative() });
const offer = z.object({
  id: z.string(), name: z.string(), shortDescription: z.string().default(''),
  beverageType: z.string(), origin: z.string().default(''), flavorNotes: z.array(z.string()).optional(), abv: z.number().finite().nonnegative().default(0), alcoholic: z.boolean(),
  sellingPrice: money, baseSellingPrice: money, availableStock: z.number().finite().nonnegative(), availability: z.boolean(), requiresVariant: z.boolean(),
  variants: z.array(variant), images: z.array(z.object({ url: z.string().url().refine(value => ['http:', 'https:'].includes(new URL(value).protocol)), alt: z.string().default('') })),
});
export const productDetailSchema = offer.extend({ description: z.string().optional() });
export const productPageSchema = z.object({
  data: z.array(offer),
  pagination: z.object({ page: z.number().int().positive(), totalPages: z.number().int().min(0), total: z.number().int().min(0), limit: z.number().int().positive() }),
});
export type ProductPage = z.infer<typeof productPageSchema>;

export async function loadCataloguePages(readPage: (page: number) => Promise<unknown>) {
  const first = productPageSchema.parse(await readPage(1));
  if (first.pagination.page !== 1 || first.pagination.totalPages > 100) throw new Error('Invalid catalogue pagination.');
  const offers = [...first.data];
  for (let page = 2; page <= first.pagination.totalPages; page += 4) {
    const pages = await Promise.all(Array.from({ length: Math.min(4, first.pagination.totalPages - page + 1) }, async (_, index) => {
      const expected = page + index;
      const result = productPageSchema.parse(await readPage(expected));
      if (result.pagination.page !== expected || result.pagination.total !== first.pagination.total || result.pagination.totalPages !== first.pagination.totalPages) throw new Error('The catalogue changed while loading. Please refresh.');
      return result;
    }));
    offers.push(...pages.flatMap((result) => result.data));
  }
  const unique = [...new Map(offers.map((item) => [item.id, item])).values()];
  if (unique.length !== first.pagination.total) throw new Error('The full catalogue could not be loaded.');
  return unique;
}
