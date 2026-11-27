import { Skeleton, LoadingStatus } from './skeleton';
export default function CartSkeleton({ compact = false }: { compact?: boolean }) {
  return <LoadingStatus label="Loading your cart" className={compact ? 'flex-1 p-6' : 'checkout-page ui-checkout-page'}>
    <Skeleton className="h-9 w-44 mb-8" />
    <div className={compact ? '' : 'checkout-grid ui-checkout-grid'}>
      <div>{Array.from({ length: 2 }, (_, index) => <div className="flex gap-4 py-5 border-b border-border" key={index}><Skeleton className="w-16 h-20 shrink-0" /><div className="flex-1"><Skeleton className="h-5 w-4/5 mb-3" /><Skeleton className="h-4 w-1/2 mb-3" /><Skeleton className="h-8 w-24" /></div></div>)}</div>
      {!compact && <div className="bg-surface-muted rounded-panel p-6"><Skeleton className="h-6 w-32 mb-8" /><Skeleton className="h-5 w-full mb-5" /><Skeleton className="h-12 w-full" /></div>}
    </div>
  </LoadingStatus>;
}
