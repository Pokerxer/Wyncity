"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Offer } from "@/lib/types";
import ShopFacetSection from "./shop-facet-section";
import {
  emptyFilters,
  contextualOptions,
  filterShop,
  pricePresets,
  type ShopFilters,
} from "@/lib/shop-filters";
type Props = {
  offers: Offer[];
  filters: ShopFilters;
  search: string;
  onApply: (value: ShopFilters) => void;
  onClose: () => void;
};
export default function ShopFilterDrawer({
  offers,
  filters,
  search,
  onApply,
  onClose,
}: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [pending, setPending] = useState(filters);
  const [optionSearch, setOptionSearch] = useState("");
  const options = useMemo(() => contextualOptions(offers, pending, search), [offers, pending, search]);
  useEffect(() => {
    const node = dialog.current,
      previous = document.body.style.overflow;
    const opener = document.activeElement;
    node?.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      node?.close();
      document.body.style.overflow = previous;
      queueMicrotask(() => { if (opener instanceof HTMLElement && opener.isConnected) opener.focus(); });
    };
  }, []);
  const invalid =
    pending.minPrice != null &&
    pending.maxPrice != null &&
    pending.minPrice > pending.maxPrice;
  const count = filterShop(offers, pending, search).length;
  return (
    <dialog
      ref={dialog}
      className="shop-filter-dialog ui-shop-filter-dialog"
      aria-labelledby="filter-title"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="filter-drawer-panel ui-filter-drawer-panel">
        <header className="filter-drawer-header ui-filter-drawer-header">
          <div>
            <span className="eyebrow ui-eyebrow">REFINE YOUR COLLECTION</span>
            <h2 id="filter-title">Filters</h2>
          </div>
          <button
            className="filter-close ui-filter-close"
            type="button"
            aria-label="Close filters"
            onClick={onClose}
          >
            ×
          </button>
        </header>
        <div className="filter-drawer-body ui-filter-drawer-body">
          <p className="filter-help ui-filter-help">Combine filters to find your bottle. Counts update with your selections.</p>
          <label className="facet-search ui-facet-search">
            <span className="sr-only ui-sr-only">Search filter options</span>
            <input
              type="search"
              placeholder="Find a country, flavour or size…"
              value={optionSearch}
              onChange={(event) => setOptionSearch(event.target.value)}
            />
          </label>
          {(["categories", "origins", "flavors", "sizes"] as const).map((key) => (
            <ShopFacetSection key={key} facet={key} options={options[key]}
              selected={pending[key]} search={optionSearch}
              onChange={(values) => setPending(current => ({ ...current, [key]: values }))} />
          ))}
          <details className="filter-section ui-filter-section" open>
            <summary>
              Alcohol (ABV)<span>{pending.abv ? "1" : "+"}</span>
            </summary>
            <div className="filter-presets ui-filter-presets">
              {[
                { label: "Alcohol-free", min: 0, max: 0 },
                { label: "Up to 15%", min: 0.1, max: 15 },
                { label: "15–30%", min: 15, max: 30 },
                { label: "30%+", min: 30, max: 100 },
              ].map((range) => (
                <button
                  type="button"
                  key={range.label}
                  aria-pressed={
                    pending.abv?.min === range.min &&
                    pending.abv?.max === range.max
                  }
                  onClick={() =>
                    setPending((value) => ({
                      ...value,
                      abv:
                        value.abv?.min === range.min &&
                        value.abv?.max === range.max
                          ? null
                          : { min: range.min, max: range.max },
                    }))
                  }
                >
                  {range.label}
                </button>
              ))}
            </div>
          </details>
          <details className="filter-section ui-filter-section" open>
            <summary>
              Price range
              <span>
                {pending.minPrice != null || pending.maxPrice != null
                  ? "1"
                  : "+"}
              </span>
            </summary>
            <div className="filter-presets ui-filter-presets">
              {pricePresets(options.maxPrice).map((range) => (
                <button
                  key={range.label}
                  type="button"
                  aria-pressed={
                    pending.minPrice === range.min &&
                    pending.maxPrice === range.max
                  }
                  onClick={() =>
                    setPending((value) => ({
                      ...value,
                      minPrice: range.min,
                      maxPrice: range.max,
                    }))
                  }
                >
                  {range.label}
                </button>
              ))}
            </div>
            <div className="price-inputs ui-price-inputs">
              <label>
                Min price (₦)
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={pending.minPrice ?? ""}
                  placeholder="0"
                  onChange={(event) =>
                    setPending((value) => ({
                      ...value,
                      minPrice:
                        event.target.value === ""
                          ? null
                          : Math.max(0, Number(event.target.value)),
                    }))
                  }
                />
              </label>
              <span>–</span>
              <label>
                Max price (₦)
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={pending.maxPrice ?? ""}
                  placeholder={String(options.maxPrice)}
                  onChange={(event) =>
                    setPending((value) => ({
                      ...value,
                      maxPrice:
                        event.target.value === ""
                          ? null
                          : Math.max(0, Number(event.target.value)),
                    }))
                  }
                />
              </label>
            </div>
            {invalid && (
              <p className="filter-error ui-filter-error" role="alert">
                Minimum price must not exceed maximum price.
              </p>
            )}
          </details>
          <details className="filter-section ui-filter-section" open>
            <summary>
              Availability<span>{pending.inStock ? "1" : "+"}</span>
            </summary>
            <div className="facet-options ui-facet-options">
              <label>
                <input
                  type="checkbox"
                  checked={pending.inStock}
                  onChange={(event) =>
                    setPending((value) => ({
                      ...value,
                      inStock: event.target.checked,
                    }))
                  }
                />
                <span>In stock only</span>
              </label>
            </div>
          </details>
        </div>
        <footer className="filter-drawer-footer ui-filter-drawer-footer">
          <p className="filter-preview ui-filter-preview" role="status">{invalid ? "Check your price range" : `${count} ${count === 1 ? "bottle matches" : "bottles match"}`}</p>
          <button
            className="filter-clear ui-filter-clear"
            type="button"
            onClick={() => setPending(emptyFilters())}
          >
            Clear all
          </button>
          <button
            className="filter-apply ui-filter-apply"
            type="button"
            disabled={invalid}
            onClick={() => {
              onApply(pending);
              onClose();
            }}
          >
            Show {count} {count === 1 ? "bottle" : "bottles"}
          </button>
        </footer>
      </div>
    </dialog>
  );
}
