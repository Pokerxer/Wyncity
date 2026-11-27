import type { Offer } from '@/lib/types';
import { loadRelated } from '@/lib/drinks';
import { categoryLabel } from '@/lib/catalogue';
import RelatedProducts from './related-products';

/** Advisory content has its own streaming boundary; purchase UI never awaits it. */
export default async function RelatedSection({ offer, catalogue, demo }: {
  offer: Offer; catalogue: Promise<Offer[]>; demo: boolean;
}) {
  const related = await loadRelated(offer, 8, catalogue);
  return related.length ? <RelatedProducts offers={related} demo={demo} typeLabel={categoryLabel(offer.beverageType)} /> : null;
}
