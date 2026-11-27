'use client';
import Link from 'next/link';
import { useTransition } from 'react';

export default function ProductError({ retry }: { error: Error & { digest?: string }; retry: () => void }) {
  const [pending, startTransition] = useTransition();
  return <section className="product-page ui-product-page">
    <Link className="back-to-shop ui-back-to-shop" href="/shop">← Back to shop</Link>
    <div className="py-12 max-w-xl">
      <p className="eyebrow ui-eyebrow">Please try again</p>
      <h1 className="text-[clamp(28px,4vw,42px)]">We couldn't load this bottle.</h1>
      <p className="text-ink-muted mb-6">The store connection is temporarily unavailable. You can retry or return to the shop.</p>
      <button type="button" className="button ui-button rounded-panel" disabled={pending} onClick={() => startTransition(retry)}>{pending ? 'Trying again…' : 'Try again'}</button>
      <p role="status" className="sr-only ui-sr-only">{pending ? 'Retrying this bottle' : ''}</p>
    </div>
  </section>;
}
