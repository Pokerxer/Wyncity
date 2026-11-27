"use client";
import { useEffect, useRef, useState } from "react";
import type { CatalogueSort } from "@/lib/catalogue";
import type { FilterChip } from "@/lib/shop-filters";

const COLUMNS = [2, 3, 4, 5] as const;

export default function ShopFilterToolbar({
  chips,
  sort,
  columns,
  dirty,
  onSort,
  onColumns,
  onOpen,
  onRemoveChip,
  onReset,
}: {
  chips: FilterChip[];
  sort: CatalogueSort;
  columns: number;
  dirty: boolean;
  onSort: (value: CatalogueSort) => void;
  onColumns: (value: number) => void;
  onOpen: () => void;
  onRemoveChip: (chip: FilterChip) => void;
  onReset: () => void;
}) {
  const sentinel = useRef<HTMLDivElement>(null);
  const [stuck, setStuck] = useState(false);
  const [footerVisible, setFooterVisible] = useState(false);
  useEffect(() => {
    const footer = document.querySelector('.footer');
    if (!footer) return;
    const observer = new IntersectionObserver(([entry]) => setFooterVisible(entry.isIntersecting));
    observer.observe(footer);
    return () => observer.disconnect();
  }, []);
  const showCompact = stuck && !footerVisible;
  useEffect(() => {
    const node = sentinel.current;
    if (!node) return;
    let observer: IntersectionObserver;
    const observe = () => {
      observer?.disconnect();
      const headerHeight = document.querySelector('.header')?.getBoundingClientRect().height ?? 0;
      observer = new IntersectionObserver(([entry]) => {
        setStuck(!entry.isIntersecting && entry.boundingClientRect.top < headerHeight);
      }, { rootMargin: `-${headerHeight}px 0px 0px 0px`, threshold: 0 });
      observer.observe(node);
    };
    observe();
    window.addEventListener('resize', observe);
    return () => { observer.disconnect(); window.removeEventListener('resize', observe); };
  }, []);

  return (
    <>
      <div className="shop-toolbar-sentinel ui-shop-toolbar-sentinel" ref={sentinel} aria-hidden="true" />
      <div
        className="shop-filter-toolbar ui-shop-filter-toolbar"
        data-stuck={stuck ? "" : undefined}
        inert={stuck}
        aria-hidden={stuck || undefined}
      >
        <button
          type="button"
          className="filter-open ui-filter-open"
          aria-label="Open filters sidebar"
          aria-haspopup="dialog"
          onClick={onOpen}
        >
          <svg viewBox="0 0 20 20" aria-hidden="true">
            <path
              d="M3 6h14M6 10h8M8 14h4"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>
          Filters
          {chips.length > 0 && (
            <span className="filter-open-count ui-filter-open-count" aria-hidden="true">
              {chips.length}
            </span>
          )}
        </button>
        <label className="filter-sort ui-filter-sort">
          <span>Sort by</span>
          <select
            value={sort}
            onChange={(event) => onSort(event.target.value as CatalogueSort)}
          >
            <option value="recommended">Available first</option>
            <option value="price-low">Price: low to high</option>
            <option value="price-high">Price: high to low</option>
            <option value="name">Name: A to Z</option>
          </select>
          <svg viewBox="0 0 20 20" aria-hidden="true">
            <path
              d="M5 8l5 5 5-5"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
          </svg>
        </label>
        <div className="grid-controls ui-grid-controls" role="group" aria-label="Grid columns">
          {COLUMNS.map((count) => (
            <button
              type="button"
              key={count}
              aria-label={`${count} columns`}
              aria-pressed={columns === count}
              onClick={() => onColumns(count)}
            >
              <svg viewBox="0 0 16 16" aria-hidden="true">
                {Array.from({ length: count }, (_, column) => (
                  <rect
                    key={column}
                    x={(column * 16) / count + 1}
                    y="2"
                    width={16 / count - 2}
                    height="12"
                    rx="1.5"
                    fill="currentColor"
                  />
                ))}
              </svg>
            </button>
          ))}
        </div>
        {dirty && (
          <button
            type="button"
            className="filter-reset ui-filter-reset"
            onClick={onReset}
          >
            Reset filters
          </button>
        )}
      </div>
      <button type="button" className="compact-filter-button ui-compact-filter-button" data-visible={showCompact || undefined}
        inert={!showCompact} aria-hidden={!showCompact || undefined} aria-label="Open filters sidebar" aria-haspopup="dialog"
        title={chips.length ? `Filters · ${chips.length} active` : 'Filters'} onClick={onOpen}>
        <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 6h14M6 10h8M8 14h4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
        {chips.length > 0 && <span className="compact-filter-count ui-compact-filter-count" aria-hidden="true">{chips.length}</span>}
      </button>
      {chips.length > 0 && (
        <div className="active-filters ui-active-filters">
          <p className="active-filters-label ui-active-filters-label">Active filters</p>
          <ul className="filter-chips ui-filter-chips">
            {chips.map((chip) => (
              <li key={chip.key}>
                <button
                  type="button"
                  onClick={() => onRemoveChip(chip)}
                  aria-label={`Remove ${chip.label} filter`}
                >
                  {chip.label}
                  <svg viewBox="0 0 16 16" aria-hidden="true">
                    <path
                      d="M4 4l8 8M12 4l-8 8"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                    />
                  </svg>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </>
  );
}
