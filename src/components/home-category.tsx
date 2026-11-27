'use client';
import { useState } from 'react';
import Link from 'next/link';
import { categoryLabel } from '@/lib/catalogue';
import Bottle from './bottle';

export default function HomeCategory({ category, demo }: {
  category: { type: string; count: number; images: { url: string; alt: string }[] }; demo: boolean;
}) {
  const [failed, setFailed] = useState<string[]>([]);
  const [loaded, setLoaded] = useState<string | null>(null);
  const image = category.images.find(image => !failed.includes(image.url));
  if (!demo && !image) return null;
  return <Link href={`/shop?type=${encodeURIComponent(category.type)}#collection`} className="ui-home-category" aria-label={`Shop ${categoryLabel(category.type)} — ${category.count} ${category.count === 1 ? 'product' : 'products'}`}>
    <div className="ui-home-category-art" aria-hidden="true">
      {image ? <>
        {loaded !== image.url && <span className="ui-home-category-loading" />}
        <img key={image.url} ref={node => {
          // Streamed images may finish before React attaches load handlers.
          if (!node?.complete) return;
          if (node.naturalWidth > 0) setLoaded(image.url);
          else setFailed(previous => previous.includes(image.url) ? previous : [...previous, image.url]);
        }} src={image.url} alt="" loading="lazy" decoding="async" data-loaded={loaded === image.url}
          onLoad={() => setLoaded(image.url)} onError={() => setFailed(previous => [...previous, image.url])} />
      </> : <Bottle kind={category.type} />}
    </div>
    <div className="ui-home-category-copy"><h3>{categoryLabel(category.type)}</h3><p>{category.count} {category.count === 1 ? 'product' : 'products'}</p><span className="ui-home-category-arrow" aria-hidden="true">↗</span></div>
  </Link>;
}
