import { categoryLabel } from '@/lib/catalogue';
import type { FacetKey } from '@/lib/shop-filters';

const titles = { categories: 'Drink type', origins: 'Origin country', flavors: 'Flavour notes', sizes: 'Size' };
const normalize = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

export default function ShopFacetSection({ facet, options, selected, search, onChange }: {
  facet: FacetKey;
  options: { value: string; count: number }[];
  selected: string[];
  search: string;
  onChange: (values: string[]) => void;
}) {
  const visible = options.filter(option => normalize(categoryLabel(option.value)).includes(normalize(search)));
  return (
    <details className="filter-section ui-filter-section" open>
      <summary>{titles[facet]}<span>{selected.length ? `${selected.length} selected` : 'All'}<svg viewBox="0 0 16 16" aria-hidden="true"><path d="m4 6 4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.5" /></svg></span></summary>
      <fieldset className="facet-options ui-facet-options">
        <legend className="sr-only ui-sr-only">{titles[facet]}</legend>
        {visible.map(option => {
          const checked = selected.includes(option.value);
          return <label key={option.value} data-selected={checked || undefined}>
            <input type="checkbox" aria-label={categoryLabel(option.value)} checked={checked} disabled={!checked && option.count === 0}
              onChange={() => onChange(checked ? selected.filter(value => value !== option.value) : [...selected, option.value])} />
            <span>{categoryLabel(option.value)}</span><small aria-label={`${option.count} bottles`}>{option.count}</small>
          </label>;
        })}
        {!visible.length && <p className="facet-empty ui-facet-empty">{options.length ? 'No matching options. Try another word.' : 'No options in this collection.'}</p>}
      </fieldset>
    </details>
  );
}
