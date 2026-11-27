import { Skeleton, LoadingStatus } from './skeleton';
export default function RelatedSkeleton() {
  return <LoadingStatus label="Loading related bottles" className="detail-related ui-detail-related related-loading">
    <Skeleton className="h-4 w-28 mb-4" /><Skeleton className="h-8 w-48 mb-6" />
    <ul className="detail-related-track ui-detail-related-track" tabIndex={-1}>
      {Array.from({ length: 4 }, (_, index) => <li className="detail-related-item ui-detail-related-item" key={index}>
        <Skeleton className="aspect-square rounded-[20px] w-full" /><Skeleton className="h-5 mt-4 w-4/5" /><Skeleton className="h-4 mt-3 w-1/2" /><Skeleton className="h-7 mt-5 w-2/3" />
      </li>)}
    </ul>
  </LoadingStatus>;
}
