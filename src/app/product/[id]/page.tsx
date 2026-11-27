import Link from 'next/link';
import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import { isDemo, loadOffer, loadSuggestionCatalogue } from '@/lib/drinks';
import ProductPurchase from '@/components/product-purchase';
import RelatedSection from '@/components/related-section';
import RelatedSkeleton from '@/components/loading/related-skeleton';
export default async function ProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  // Start both tasks together, but await only the authoritative bottle. Awaiting
  // Promise.all here would put advisory paging back on the critical path.
  const offerRequest = loadOffer(id);
  const catalogue = loadSuggestionCatalogue().catch(() => []);
  const offer = await offerRequest;
  if (offer === null) notFound();
  if (!offer) return <section className="empty ui-empty"><h1>This bottle is temporarily unavailable.</h1><Link className="button ui-button" href={`/product/${encodeURIComponent(id)}`}>Try again</Link></section>;
  return <section className="product-page ui-product-page">
    <Link className="back-to-shop ui-back-to-shop" href="/shop">← Back to shop</Link>
    {isDemo() && <p className="demo-note ui-demo-note">Design preview · Sample products and illustrative prices. Payments are disabled.</p>}
    <ProductPurchase offer={offer} demo={isDemo()} whatsappContact={{ phone: process.env.WHATSAPP_NUMBER || '', alternatePhone: process.env.WHATSAPP_ALTERNATE_NUMBER, siteUrl: process.env.SITE_URL || '' }} />
    <Suspense fallback={<RelatedSkeleton />}><RelatedSection offer={offer} catalogue={catalogue} demo={isDemo()} /></Suspense>
  </section>;
}
