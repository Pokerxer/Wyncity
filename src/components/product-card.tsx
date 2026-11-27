"use client";
import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import CardCartControl from "./card-cart-control";
import {
  availableOffer,
  purchaseOption,
  startingPrice,
} from "@/lib/catalogue";
import { useCart } from '@/store/hooks';
import { safeCartImage } from '@/lib/cart';
import Bottle from "./bottle";
import { naira, type Offer } from "@/lib/types";

const LOW_STOCK = 5;

export default function ProductCard({
  offer,
  demo,
  requireImage = false,
}: {
  offer: Offer;
  demo: boolean;
  index?: number;
  requireImage?: boolean;
}) {
  const { cart } = useCart();
  const displayPrice = startingPrice(offer);
  const purchasable = offer.requiresVariant ? offer.variants : [undefined];
  const stock = Math.max(
    0,
    ...purchasable.map((variant) => purchaseOption(offer, variant).stock),
  );
  const offered = availableOffer(offer);
  const inCart = cart
    .filter((entry) => entry.subProductId === offer.id)
    .reduce((total, entry) => total + entry.quantity, 0);
  const badge = !offered
    ? offer.availability
      ? "Sold out"
      : "Unavailable"
    : stock <= LOW_STOCK
      ? `Only ${stock} left`
      : "In stock";
  const badgeState = !offered ? "out" : stock <= LOW_STOCK ? "low" : "in";
  const [failedImages, setFailedImages] = useState<string[]>([]);
  const image = requireImage ? offer.images.find(image => safeCartImage(image.url) && !failedImages.includes(image.url)) : offer.images[0];
  const [failedImage, setFailedImage] = useState<string | null>(null);
  if (requireImage && !demo && !image) return null;

  return (
    <article className="product-card ui-product-card">
      <div className="product-art ui-product-art">
        <Link
          href={`/product/${offer.id}`}
          className="product-image-link ui-product-image-link"
          aria-label={`View ${offer.name}`}
        >
          {demo ? (
            <Bottle kind={offer.beverageType} />
          ) : !image || failedImage === image.url ? (
            <div className="product-image-placeholder ui-product-image-placeholder" role="img" aria-label={`Image unavailable for ${offer.name}`}>
              <span>Image unavailable</span>
            </div>
          ) : (
            <Image
              src={image.url}
              alt={image.alt || offer.name}
              fill
              sizes="(max-width: 600px) 90vw, (max-width: 900px) 43vw, 40vw"
              onError={() => { if (requireImage) setFailedImages(previous => [...previous, image.url]); else setFailedImage(image.url); }}
            />
          )}
        </Link>
        <p className="stock-badge ui-stock-badge" data-state={badgeState}>
          {badge}
        </p>
        <CardCartControl offer={offer} />
      </div>
      <div className="product-info ui-product-info">
        <h3>
          <Link href={`/product/${offer.id}`}>{offer.name}</Link>
        </h3>
        <p className="product-origin ui-product-origin"><span>{offer.abv}% ABV</span>{offer.origin && <span>{offer.origin}</span>}</p>
        <p className="product-price ui-product-price">
          {displayPrice == null ? "Currently unavailable" : naira(displayPrice, 2)}
          {inCart > 0 && <span className="product-in-cart ui-product-in-cart">{inCart} in cart</span>}
        </p>
      </div>
    </article>
  );
}
