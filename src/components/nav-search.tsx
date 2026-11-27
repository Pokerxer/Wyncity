'use client';
import { useEffect, useRef, useState, useTransition } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { suggestionRows } from '@/lib/search-index';
import { clearRecentSearches, readRecentSearches, rememberSearch } from '@/lib/recent-searches';

import { useSearchIndex } from './use-search-index';
import SearchSuggestions, { searchListId as listId, searchOptionId as optionId } from './search-suggestions';

export default function NavSearch({ onOpen }: { onOpen: () => void }) {
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const { index, status, retry } = useSearchIndex(open);
  const [recent, setRecent] = useState<string[]>([]);
  const [cursor, setCursor] = useState(-1);
  const [pending, startTransition] = useTransition();
  const trigger = useRef<HTMLButtonElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const closing = useRef(false);

  const dismiss = () => {
    if (closing.current) return;
    const node = dialog.current;
    if (!node || window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setOpen(false); return; }
    closing.current = true;
    node.animate([{ opacity: 1, transform: 'translateY(0) scale(1)' }, { opacity: 0, transform: 'translateY(8px) scale(.985)' }], { duration: 160, easing: 'ease-in', fill: 'forwards' })
      .finished.catch(() => {}).finally(() => { closing.current = false; setOpen(false); });
  };

  const launch = () => {
    setQuery(pathname === '/shop' ? new URLSearchParams(window.location.search).get('q') || '' : '');
    setRecent(readRecentSearches());
    setCursor(-1);
    onOpen();
    setOpen(true);
  };

  const run = (value: string) => {
    const trimmed = value.trim().slice(0, 120);
    setQuery(trimmed);
    setRecent(rememberSearch(trimmed));
    setOpen(false);
    const params = new URLSearchParams(pathname === '/shop' ? window.location.search : '');
    if (trimmed) params.set('q', trimmed);
    else params.delete('q');
    startTransition(() => {
      router.push(`/shop${params.size ? `?${params}` : ''}#collection`);
    });
  };

  useEffect(() => {
    const shortcut = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (event.key !== '/' || event.metaKey || event.ctrlKey || event.altKey || open) return;
      if (target?.isContentEditable || target?.closest('input, textarea, select, dialog')) return;
      event.preventDefault();
      trigger.current?.click();
    };
    window.addEventListener('keydown', shortcut);
    return () => window.removeEventListener('keydown', shortcut);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const node = dialog.current;
    const previous = document.body.style.overflow;
    node?.showModal();
    input.current?.focus();
    input.current?.select();
    document.body.style.overflow = 'hidden';
    return () => {
      node?.close();
      document.body.style.overflow = previous;
      trigger.current?.focus();
    };
  }, [open]);

  const rows = suggestionRows(index, query, recent);
  const active = cursor < rows.length ? cursor : -1;

  const move = (delta: number) => {
    if (!rows.length) return;
    setCursor(current => {
      const next = current + delta;
      if (next < 0) return rows.length - 1;
      if (next >= rows.length) return 0;
      return next;
    });
  };

  useEffect(() => {
    if (open && active >= 0) document.getElementById(optionId(active))?.scrollIntoView({ block: 'nearest' });
  }, [open, active]);

  const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.nativeEvent.isComposing) return;
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      move(1);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      move(-1);
    } else if (event.key === 'Enter' && active >= 0) {
      // Cancelling the keydown also cancels implicit form submission, so a
      // highlighted row is chosen rather than the raw text being searched.
      event.preventDefault();
      run(rows[active].value);
    }
  };

  return (
    <>
      <button
        ref={trigger}
        type="button"
        className={`nav-search-trigger ui-nav-search-trigger ${pending ? ' is-pending' : ''}`}
        aria-label="Open search"
        aria-haspopup="dialog"
        aria-busy={pending}
        onClick={launch}
      >
        {pending ? (
          <span className="nav-search-spinner ui-nav-search-spinner" aria-hidden="true" />
        ) : (
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
            <circle cx="10.5" cy="10.5" r="6.5" />
            <path d="m16 16 5 5" />
          </svg>
        )}
        <span className="nav-search-label ui-nav-search-label">Search</span>
      </button>
      {open && (
        <dialog
          ref={dialog}
          className="nav-search-dialog ui-nav-search-dialog"
          aria-labelledby="nav-search-title"
          onCancel={event => {
            event.preventDefault();
            dismiss();
          }}
          onClick={event => {
            if (event.target !== event.currentTarget) return;
            const rect = event.currentTarget.getBoundingClientRect();
            if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom)
              dismiss();
          }}
        >
          <div className="nav-search-heading ui-nav-search-heading">
            <div>
              <p className="eyebrow ui-eyebrow">FIND YOUR NEXT FAVOURITE</p>
              <h2 id="nav-search-title">Search the collection</h2>
            </div>
            <button type="button" className="nav-search-close ui-nav-search-close" aria-label="Close search" onClick={dismiss}>
              ×
            </button>
          </div>
          <p id="nav-search-help" className="nav-search-help ui-nav-search-help">Find bottles by name, origin, flavour or size.</p>
          <form role="search" onSubmit={event => { event.preventDefault(); run(query); }}>
            <div className="nav-search-bar ui-nav-search-bar">
              <label className="nav-search-field ui-nav-search-field">
                <span className="sr-only ui-sr-only">Search the collection</span>
                <input
                  ref={input}
                  type="search"
                  aria-describedby="nav-search-help"
                  aria-expanded={rows.length > 0}
                  aria-controls={rows.length ? listId : undefined}
                  aria-autocomplete="list"
                  aria-activedescendant={active >= 0 ? optionId(active) : undefined}
                  value={query}
                  maxLength={120}
                  autoComplete="off"
                  enterKeyHint="search"
                  placeholder="Search bottles, origins and flavours…"
                  onChange={event => {
                    setQuery(event.target.value);
                    setCursor(-1);
                  }}
                  onKeyDown={onKeyDown}
                />
              </label>
              {query && <button type="button" className="ui-search-clear" aria-label="Clear search" onClick={() => { setQuery(''); setCursor(-1); input.current?.focus(); }}>×</button>}
              <button className="nav-search-go ui-nav-search-go" type="submit" aria-label="Search bottles">
                <span className="nav-search-go-label ui-nav-search-go-label">Search</span>
                <span aria-hidden="true">→</span>
              </button>
            </div>
          </form>
          {rows.length > 0 && (
            <div className="nav-search-results ui-nav-search-results">
              <div className="nav-search-results-head ui-nav-search-results-head">
                  <span>{query.trim() ? 'Suggestions' : 'Recent searches'}</span>
                  {!query.trim() && <button type="button" onClick={() => { clearRecentSearches(); setRecent([]); setCursor(-1); }}>Clear</button>}
              </div>
              <SearchSuggestions rows={rows} active={active} choose={run} hover={setCursor} />
            </div>
          )}
          <div className="ui-search-status" role="status" aria-live="polite">
            {status === 'loading' && <span>Loading live suggestions…</span>}
            {status === 'error' && <><span>Suggestions are unavailable. You can still search the collection.</span><button type="button" onClick={retry}>Retry suggestions</button></>}
            {status === 'ready' && query.trim() && !rows.length && <span>No suggestions for “{query}”. Try another term or search all bottles.</span>}
          </div>
          {!query.trim() && index.types.length > 0 && <div className="ui-search-discover"><p>Browse by drink type</p><div>{index.types.map(type => <button type="button" key={type} onClick={() => run(type)}>{type} <span aria-hidden="true">↗</span></button>)}</div></div>}
          <button className="ui-search-browse" type="button" onClick={() => run(query)}>{query.trim() ? `See all results for “${query.trim()}”` : 'Explore the full collection'} <span aria-hidden="true">→</span></button>
          <p className="nav-search-hint ui-nav-search-hint">
            {rows.length
              ? 'Use ↑ ↓ to choose, Enter to search, Escape to close.'
              : 'Press Escape to close. Use / to open search anywhere.'}
          </p>
        </dialog>
      )}
    </>
  );
}
