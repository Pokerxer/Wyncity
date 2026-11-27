import { useState } from 'react';
import { suggestionLabel, type SuggestionRow } from '@/lib/search-index';

export const searchListId = 'nav-search-listbox';
export const searchOptionId = (position: number) => `${searchListId}-option-${position}`;
function Preview({ row }: { row: SuggestionRow }) {
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  return <span className="ui-search-preview" aria-hidden="true">
    {(!row.product?.imageUrl || failed || !loaded) && (row.kind === 'recent' ? '↺' : row.kind === 'type' ? '◇' : '⌕')}
    {row.product?.imageUrl && !failed && <img src={row.product.imageUrl} alt="" loading="lazy" data-loaded={loaded} onLoad={() => setLoaded(true)} onError={() => setFailed(true)} />}
  </span>;
}
export default function SearchSuggestions({ rows, active, choose, hover }: {
  rows: SuggestionRow[]; active: number; choose: (value: string) => void; hover: (position: number) => void;
}) {
  return <ul id={searchListId} role="listbox" aria-label="Search suggestions" className="nav-search-list ui-nav-search-list">
    {rows.map((row, position) => <li key={`${row.kind}:${row.value}`} id={searchOptionId(position)} role="option" aria-selected={position === active}
      className={`nav-search-option ui-nav-search-option ${position === active ? 'is-active' : ''}`}
      onMouseEnter={() => hover(position)} onMouseDown={event => event.preventDefault()} onClick={() => choose(row.value)}>
      <Preview row={row} />
      <span className="ui-search-option-copy"><span className="nav-search-option-label ui-nav-search-option-label">{row.value}</span>
        {row.product && <small>{[row.product.type, row.product.origin, row.product.sizes.join(' / ')].filter(Boolean).join(' · ')}</small>}</span>
      <span className="nav-search-option-kind ui-nav-search-option-kind">{row.kind === 'recent' ? 'Recent' : suggestionLabel[row.kind]}</span>
      <span className="ui-search-option-arrow" aria-hidden="true">↗</span>
    </li>)}
  </ul>;
}
