"use client";
import {
  useCallback,
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { Offer } from "@/lib/types";
import type { CatalogueSort } from "@/lib/catalogue";
import {
  emptyFilters,
  filterChips,
  filterOptions,
  filterShop,
  filtersEqual,
  type FilterChip,
  type ShopFilters,
} from "@/lib/shop-filters";
import { parseShopState, shopQuery, shopStateDefaults } from "@/lib/shop-url";
import ShopCategoryRail from "./shop-category-rail";
import ShopFilterDrawer from "./shop-filter-drawer";
import ShopFilterToolbar from "./shop-filter-toolbar";
import ShopResults from "./shop-results";

const PAGE_SIZE = 12;

export default function Catalogue({
  offers,
  demo,
  initial,
}: {
  offers: Offer[];
  demo: boolean;
  initial: { filters: ShopFilters; search: string; sort: CatalogueSort };
}) {
  const [filters, setFilters] = useState(initial.filters);
  const [search, setSearch] = useState(initial.search);
  const [sort, setSort] = useState(initial.sort);
  const [columns, setColumns] = useState(5);
  const [limit, setLimit] = useState(PAGE_SIZE);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [settling, setSettling] = useState(false);
  const synced = useRef(initial);

  const deferredSearch = useDeferredValue(search);
  const categories = useMemo(
    () => filterOptions(offers).categories,
    [offers],
  );
  const selected = useMemo(
    () => filterShop(offers, filters, deferredSearch, sort),
    [offers, filters, deferredSearch, sort],
  );
  const visible = selected.slice(0, limit);
  const facetChips = useMemo(() => filterChips(filters), [filters]);
  const chips = useMemo<FilterChip[]>(
    () =>
      search.trim()
        ? [
            {
              key: "search",
              label: `“${search.trim()}”`,
              remove: () => ({ ...filters }),
            },
            ...facetChips,
          ]
        : facetChips,
    [facetChips, filters, search],
  );
  const dirty = !shopStateDefaults({ filters, search: search.trim(), sort });

  const updateFilters = useCallback((next: ShopFilters) => {
    setFilters(next);
    setLimit(PAGE_SIZE);
  }, []);
  const reset = useCallback(() => {
    setFilters(emptyFilters());
    setSearch("");
    setSort("recommended");
    setLimit(PAGE_SIZE);
  }, []);

  useEffect(() => {
    const before = synced.current;
    const facetsChanged =
      !filtersEqual(before.filters, filters) || before.sort !== sort;
    const searchChanged = before.search !== search;
    if (!facetsChanged && !searchChanged) return;
    const next = { filters, search, sort };
    synced.current = next;
    const query = shopQuery(next);
    const url = query ? `/shop?${query}` : "/shop";
    if (facetsChanged) window.history.pushState(window.history.state, "", url);
    else window.history.replaceState(window.history.state, "", url);
  }, [filters, search, sort]);

  useEffect(() => {
    const restore = () => {
      const next = parseShopState(window.location.search);
      synced.current = next;
      setFilters(next.filters);
      setSearch(next.search);
      setSort(next.sort);
      setLimit(PAGE_SIZE);
    };
    window.addEventListener("popstate", restore);
    return () => window.removeEventListener("popstate", restore);
  }, []);

  useEffect(() => {
    if (!settling) return;
    const timer = window.setTimeout(() => setSettling(false), 200);
    return () => window.clearTimeout(timer);
  }, [settling, columns]);

  const removeChip = (chip: FilterChip) => {
    if (chip.key === "search") {
      setSearch("");
      setLimit(PAGE_SIZE);
      return;
    }
    updateFilters(chip.remove());
  };

  return (
    <section id="collection" className="collection ui-collection" aria-labelledby="collection-title">
      <ShopFilterToolbar
        chips={chips}
        sort={sort}
        columns={columns}
        dirty={dirty}
        onSort={(value) => {
          setSort(value);
          setLimit(PAGE_SIZE);
        }}
        onColumns={(value) => {
          setColumns(value);
          setSettling(true);
        }}
        onOpen={() => setDrawerOpen(true)}
        onRemoveChip={removeChip}
        onReset={reset}
      />
      {drawerOpen && (
        <ShopFilterDrawer
          offers={offers}
          filters={filters}
          search={search}
          onClose={() => setDrawerOpen(false)}
          onApply={updateFilters}
        />
      )}
      <ShopCategoryRail
        categories={categories}
        selected={filters.categories}
        total={offers.length}
        onSelect={(value) => updateFilters({ ...filters, categories: value ? [value] : [] })}
      />
      <ShopResults
        visible={visible}
        matched={selected.length}
        remaining={selected.length - visible.length}
        columns={columns}
        demo={demo}
        inStock={filters.inStock}
        settling={settling}
        onToggleInStock={(value) => updateFilters({ ...filters, inStock: value })}
        onShowMore={() => setLimit((current) => current + PAGE_SIZE)}
        onReset={reset}
      />
    </section>
  );
}