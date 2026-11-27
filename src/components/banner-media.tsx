'use client';
import { useState } from 'react';
import type { HeroBanner } from '@/lib/banners';
import { safeBannerLink } from '@/lib/banners';

export default function BannerMedia({ banner }: { banner: HeroBanner }) {
  const [failed, setFailed] = useState(false);
  const destination = safeBannerLink(banner.ctaLink);
  const link = ['/#collection', '#collection'].includes(destination || '') ? '/shop' : destination;
  const media = failed ? (
    <div className="banner-unavailable ui-banner-unavailable" role="status">
      <p>The banner image is currently unavailable.</p>
    </div>
  ) : (
    <picture>
      {banner.mobileImage && <source media="(max-width: 700px)" srcSet={banner.mobileImage.url} />}
      <img src={banner.image.url} alt={banner.image.alt || banner.title || 'Wyn City collection'}
        loading="eager" fetchPriority="high" decoding="async"
        style={{ objectFit: banner.imageFit }} onError={() => setFailed(true)} />
    </picture>
  );
  return (
    <div className={`banner-media ui-banner-media ${banner.mobileImage && banner.mobileImage.url !== banner.image.url ? ' has-mobile-art' : ''}`}>
      {link && !failed ? <a href={link} aria-label={banner.ctaText || banner.title || 'Explore the collection'}>{media}</a> : media}
    </div>
  );
}
