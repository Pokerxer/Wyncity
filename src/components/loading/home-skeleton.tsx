import { LoadingStatus, Skeleton } from './skeleton';
export default function HomeSkeleton() {
  return <LoadingStatus label="Loading the homepage collection"><div className="ui-home-section"><Skeleton className="h-8 w-64 mb-6" /><div className="ui-home-categories">{Array.from({ length: 6 }, (_, index) => <Skeleton key={index} className="h-40 rounded-[16px]" />)}</div></div><div className="ui-home-section ui-home-products"><div className="ui-home-heading"><Skeleton className="h-8 w-64 mb-6" /></div><div className="ui-home-product-grid">{Array.from({ length: 10 }, (_, index) => <div key={index}><Skeleton className="aspect-square rounded-[20px]" /><Skeleton className="h-5 w-4/5 mt-4" /><Skeleton className="h-6 w-1/2 mt-4" /></div>)}</div></div></LoadingStatus>;
}
