import Link from 'next/link';
import { Suspense } from 'react';
import Hero from '@/components/hero';
import HomeCollection from '@/components/home-collection';
import HomeGuide from '@/components/home-guide';
import HomeSkeleton from '@/components/loading/home-skeleton';
import { isDemo, loadHomeBanners } from '@/lib/drinks';
export const dynamic = 'force-dynamic';
export default async function Home() {
  const banners = await loadHomeBanners().catch(() => []);
  return <>
    <Hero banners={banners} />
    <Suspense fallback={<HomeSkeleton />}><HomeCollection /></Suspense>
    <HomeGuide demo={isDemo()} />
  </>;
}
