import ProductSkeleton from '@/components/loading/product-skeleton';
import { isDemo } from '@/lib/drinks';
export default function Loading() { return <ProductSkeleton demo={isDemo()} />; }
