'use client';
import { useState } from 'react';
import { safeCartImage } from '@/lib/cart';

export default function CartThumbnail({ url, name }: { url?: string; name: string }) {
  const [failed, setFailed] = useState<string>();
  const src = safeCartImage(url);
  return <div className="cart-thumbnail ui-cart-thumbnail">
    {src && src !== failed ? <img src={src} alt={name} loading="lazy" decoding="async" onError={() => setFailed(src)} /> :
      <svg role="img" aria-label={`Image unavailable for ${name}`} viewBox="0 0 32 64" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M12 2h8v17c0 5 7 7 7 15v25c0 2-2 3-4 3H9c-2 0-4-1-4-3V34c0-8 7-10 7-15V2Z" /><path d="M5 37h22v15H5" /></svg>}
  </div>;
}
