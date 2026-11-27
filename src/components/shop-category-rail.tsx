"use client";
import { categoryLabel } from "@/lib/catalogue";

export type CategoryEntry = { value: string; count: number };

export default function ShopCategoryRail({
  categories,
  selected,
  total,
  onSelect,
}: {
  categories: CategoryEntry[];
  selected: string[];
  total: number;
  onSelect: (value: string | null) => void;
}) {
  return (
    <div className="category-rail ui-category-rail">
      <div className="categories ui-categories" role="group" aria-label="Filter by drink type">
        <button
          type="button"
          className="category-pill ui-category-pill category-all ui-category-all"
          aria-pressed={selected.length === 0}
          aria-label="All bottles"
          onClick={() => onSelect(null)}
        >
          All bottles <span aria-hidden="true">{total}</span>
        </button>
        {categories.map(({ value, count }) => (
          <button
            type="button"
            key={value}
            className="category-pill ui-category-pill"
            aria-label={categoryLabel(value)}
            aria-pressed={selected.length === 1 && selected[0] === value}
            onClick={() => onSelect(value)}
          >
            {categoryLabel(value)} <span aria-hidden="true">{count}</span>
          </button>
        ))}
      </div>
    </div>
  );
}