import { Skeleton, LoadingStatus } from './skeleton';
export default function ProductSkeleton({ demo }: { demo: boolean }) {
  return <LoadingStatus label="Loading this bottle" className="product-page ui-product-page product-loading">
    <Skeleton className="h-5 w-28 mb-8" />
    {demo && <Skeleton className="h-11 w-full mb-5" />}
    <div className="product-detail ui-product-detail">
      <div><Skeleton className="detail-image-stage ui-detail-image-stage w-full rounded-[24px]" /><div className="flex gap-3 mt-3"><Skeleton className="h-[86px] w-[76px]" /><Skeleton className="h-[86px] w-[76px]" /></div></div>
      <div className="detail-information ui-detail-information">
        <Skeleton className="h-3 w-16 mb-5" /><Skeleton className="h-10 w-4/5 mb-3" /><Skeleton className="h-10 w-3/5 mb-5" />
        <Skeleton className="h-5 w-full mb-6" /><Skeleton className="h-4 w-24 mb-5" /><Skeleton className="h-9 w-40 mb-7" />
        <div className="rounded-panel bg-surface-muted p-4 mb-5"><Skeleton className="h-5 w-32 mb-5" /><div className="flex gap-3"><Skeleton className="h-[82px] w-[116px]" /><Skeleton className="h-[82px] w-[116px]" /></div></div>
        <div className="flex justify-between items-center mb-5"><Skeleton className="h-4 w-16" /><Skeleton className="h-12 w-28" /></div>
        <Skeleton className="h-[54px] w-full mb-12" /><div className="grid grid-cols-3 gap-4"><Skeleton className="h-8" /><Skeleton className="h-8" /><Skeleton className="h-8" /></div>
      </div>
    </div>
  </LoadingStatus>;
}
