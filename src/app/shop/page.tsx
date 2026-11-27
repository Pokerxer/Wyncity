import Hero from "@/components/hero";
import Catalogue from "@/components/catalogue";
import { loadShop, loadShopBanners } from "@/lib/drinks";
import { parseShopState, shopQuery } from "@/lib/shop-url";

export const dynamic = "force-dynamic";

export default async function Shop({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const initial = parseShopState(await searchParams);
  try {
    const [{ offers, demo }, bannerResult] = await Promise.all([
      loadShop(),
      loadShopBanners().then(banners => ({ banners, failed: false })).catch(() => ({ banners: [], failed: true })),
    ]);
    return (
      <>
        <Hero banners={bannerResult.banners} label="Featured shop collection" />
        {bannerResult.failed && <p className="shop-banner-error ui-shop-banner-error" role="status">Shop banners are temporarily unavailable.</p>}
      <div className="shop-page ui-shop-page">
        <h1 id="collection-title" className="sr-only ui-sr-only">Shop</h1>
        {demo && <p className="demo-note ui-demo-note shop-demo-note ui-shop-demo-note">Design preview · Sample products and illustrative prices. Payments are disabled.</p>}
        <Catalogue key={shopQuery(initial)} offers={offers} demo={demo} initial={initial} />
      </div>
      </>
    );
  } catch {
    return (
      <section className="empty ui-empty">
        <h1>The shop is temporarily unavailable.</h1>
        <p>Please try again shortly.</p>
        <a className="button ui-button" href="/shop">
          Try again
        </a>
      </section>
    );
  }
}