import { z } from 'zod';

const imageUrl = z.string().url().refine((value) => {
  const url = new URL(value);
  return ['https:', 'http:'].includes(url.protocol) && !url.username && !url.password;
}, 'Banner images must use public HTTP or HTTPS URLs.');
const image = z.object({ url: imageUrl, alt: z.string().optional().default('') });
const bannerSchema = z.object({
  id: z.string(),
  title: z.string().default(''),
  subtitle: z.string().default(''),
  description: z.string().default(''),
  placement: z.string(),
  displayOrder: z.number().default(0),
  image,
  mobileImage: image.nullish(),
  imageFit: z.enum(['contain', 'cover']).default('contain'),
  ctaText: z.string().default(''),
  ctaLink: z.string().default(''),
  imageClickable: z.boolean().default(false),
  deviceTargeting: z.object({
    desktop: z.boolean().default(true),
    mobile: z.boolean().default(true),
    tablet: z.boolean().default(true),
  }).default({ desktop: true, mobile: true, tablet: true }),
});
export type HeroBanner = z.infer<typeof bannerSchema>;

export function safeBannerLink(value: string): string | null {
  if (!value || /[\s\\]/.test(value)) return null;
  if (value.startsWith('#') || (value.startsWith('/') && !value.startsWith('//'))) return value;
  try {
    const url = new URL(value);
    return ['https:', 'http:'].includes(url.protocol) && !url.username && !url.password ? value : null;
  } catch {
    return null;
  }
}

function selectPlacement(banners: HeroBanner[], placement: string): HeroBanner[] {
  return banners.filter((banner) => banner.placement === placement &&
    Object.values(banner.deviceTargeting).some(Boolean))
    .sort((a, b) => a.displayOrder - b.displayOrder);
}

export function selectHeroBanners(value: unknown): HeroBanner[] {
  return selectPlacement(z.array(bannerSchema).parse(value), 'home_hero');
}

export function selectShopBanners(value: unknown): HeroBanner[] {
  return selectPlacement(z.array(bannerSchema).parse(value), 'shop');
}
