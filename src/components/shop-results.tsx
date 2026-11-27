"use client";
import type { Offer } from "@/lib/types";
import CountUp from "./count-up";
import ProductCard from "./product-card";

const bottleWord = (count: number) => (count === 1 ? "bottle" : "bottles");

export default function ShopResults({
  visible,
  matched,
  remaining,
  columns,
  demo,
  inStock,
  settling,
  onToggleInStock,
  onShowMore,
  onReset,
}: {
  visible: Offer[];
  matched: number;
  remaining: number;
  columns: number;
  demo: boolean;
  inStock: boolean;
  settling: boolean;
  onToggleInStock: (value: boolean) => void;
  onShowMore: () => void;
  onReset: () => void;
}) {
  const summary = `Showing ${visible.length} of ${matched} ${bottleWord(matched)}`;
  return (
    <>
      <div className="catalogue-results ui-catalogue-results">
        <p className="sr-only ui-sr-only" role="status">
          {summary}
        </p>
        <p className="result-count ui-result-count" aria-hidden="true">
          Showing <CountUp value={visible.length} /> of {matched}{" "}
          {bottleWord(matched)}
        </p>
        <label className="stock-toggle ui-stock-toggle">
          <input
            type="checkbox"
            checked={inStock}
            onChange={(event) => onToggleInStock(event.target.checked)}
          />
          <span className="stock-toggle-track ui-stock-toggle-track" aria-hidden="true">
            <span className="stock-toggle-thumb ui-stock-toggle-thumb" />
          </span>
          In stock only
        </label>
      </div>
      {visible.length === 0 ? (
        <div className="catalogue-empty ui-catalogue-empty">
          <svg viewBox="0 0 64 64" aria-hidden="true">
            <circle cx="32" cy="32" r="26" fill="var(--primary-soft)" />
            <path
              d="M32 16v22M32 44v4"
              stroke="var(--primary)"
              strokeWidth="4"
              strokeLinecap="round"
            />
          </svg>
          <h2>No bottles match your search.</h2>
          <p>
            Try a different spelling, widen the price range, or clear the
            filters to see the whole collection again.
          </p>
          <button type="button" className="button ui-button" onClick={onReset}>
            View all bottles
          </button>
        </div>
      ) : (
        <>
          <div
            className={`product-grid ui-product-grid shop-grid ui-shop-grid columns-${columns}`}
            data-settling={settling ? "" : undefined}
          >
            {visible.map((offer, index) => (
              <ProductCard
                key={offer.id}
                offer={offer}
                demo={demo}
                index={index}
              />
            ))}
          </div>
          {remaining > 0 && (
            <div className="catalogue-more ui-catalogue-more">
              <div
                className="catalogue-progress ui-catalogue-progress"
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={matched}
                aria-valuenow={visible.length}
                aria-label="Bottles shown"
              >
                <span style={{ width: `${(visible.length / matched) * 100}%` }} />
              </div>
              <p>
                {remaining} more {bottleWord(remaining)} to explore
              </p>
              <button
                type="button"
                className="button ui-button secondary"
                onClick={onShowMore}
              >
                Show more bottles <span aria-hidden="true">↓</span>
              </button>
            </div>
          )}
        </>
      )}
    </>
  );
}