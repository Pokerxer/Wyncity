import Link from 'next/link';
import { loadShop } from '@/lib/drinks';
import { homeCategories, homeSelection } from '@/lib/homepage';
import ProductCard from './product-card';
import HomeCategorySlider from './home-category-slider';

export default async function HomeCollection() {
  try {
    const { offers, demo } = await loadShop();
    const categories = homeCategories(offers).filter(category => demo || category.images.length > 0);
    const selected = homeSelection(offers, 10, !demo);
    return <>
      {demo && <p className="demo-note ui-demo-note">Design preview · Sample products and illustrative prices.</p>}
      {categories.length > 0 && <section className="ui-home-section" aria-labelledby="home-categories-title">
        <div className="ui-home-heading"><div><p className="eyebrow ui-eyebrow">FIND YOUR POUR</p><h2 id="home-categories-title">Shop by drink type</h2></div><Link href="/shop">Browse everything ↗</Link></div>
        <HomeCategorySlider categories={categories} demo={demo} />
      </section>}
      <section id="home-collection" className="ui-home-section ui-home-products" aria-labelledby="home-products-title">
        <div className="ui-home-heading"><div><p className="eyebrow ui-eyebrow">SOMETHING FOR YOUR TABLE</p><h2 id="home-products-title">Explore the collection</h2></div><Link href="/shop?stock=1#collection">Shop available bottles ↗</Link></div>
        {selected.length ? <div className="ui-home-product-grid">{selected.map(offer => <ProductCard key={offer.id} offer={offer} demo={demo} requireImage={!demo} />)}</div> : <p>No products are available to display right now. <Link href="/shop">Browse the catalogue ↗</Link></p>}
      </section>
    </>;
  } catch {
    return <section className="ui-home-section ui-home-notice" aria-labelledby="home-catalogue-error"><h2 id="home-catalogue-error">The collection is temporarily unavailable</h2><p>We couldn’t load the latest products. Please try again shortly.</p><Link className="button ui-button" href="/">Try again ↗</Link></section>;
  }
}
