import { Skeleton, LoadingStatus } from './skeleton';
export default function CollectionSkeleton() {
  return <LoadingStatus label="Loading the bottle collection" className="shop-page ui-shop-page">
    <section className="collection ui-collection">
      <div className="shop-filter-toolbar ui-shop-filter-toolbar"><Skeleton className="h-11 flex-1 min-w-40" /><Skeleton className="h-11 w-28" /><Skeleton className="h-11 w-28" /></div>
      <div className="flex gap-3 overflow-hidden mb-6">{Array.from({ length: 5 }, (_, index) => <Skeleton key={index} className="h-[46px] w-[118px] shrink-0 rounded-pill" />)}</div>
      <div className="product-grid ui-product-grid shop-grid ui-shop-grid columns-5" aria-hidden="true">
        {Array.from({ length: 10 }, (_, index) => <div className="product-card ui-product-card skeleton-card" key={index}>
          <Skeleton className="aspect-square w-full rounded-[24px]" /><Skeleton className="h-[14px] mt-5 mb-3" /><Skeleton className="h-[14px] w-1/2" />
        </div>)}
      </div>
    </section>
  </LoadingStatus>;
}
