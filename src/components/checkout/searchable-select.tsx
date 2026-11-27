'use client';
import { useEffect, useId, useRef, useState } from 'react';
type Option = { value: string; label: string };
export default function SearchableSelect({
  name,
  label,
  value,
  options,
  onChange,
  disabled = false,
  placeholder = 'Choose an option',
}: {
  name: string;
  label: string;
  value: string;
  options: Option[];
  onChange: (value: string) => void;
  disabled?: boolean;
  placeholder?: string;
}) {
  const id = useId(),
    root = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false),
    [query, setQuery] = useState(''),
    [active, setActive] = useState(0);
  const selected = options.find((option) => option.value === value);
  const filtered = options.filter((option) =>
    option.label.toLowerCase().includes(query.toLowerCase()),
  );
  useEffect(() => {
    if (disabled) setOpen(false);
  }, [disabled]);
  useEffect(() => {
    const outside = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, []);
  function choose(option: Option) {
    onChange(option.value);
    setOpen(false);
    setQuery('');
  }
  return (
    <div className="delivery-select ui-delivery-select" ref={root}>
      <label htmlFor={id}>{label}</label>
      <div className="delivery-select-trigger">
        <span className="delivery-select-icon" aria-hidden="true">
          ⌖
        </span>
        <input
          id={id}
          role="combobox"
          aria-expanded={open}
          aria-controls={id + '-list'}
          aria-autocomplete="list"
          aria-activedescendant={
            open && filtered[active] ? id + '-option-' + active : undefined
          }
          autoComplete="off"
          disabled={disabled}
          value={open ? query : selected?.label || ''}
          placeholder={placeholder}
          onFocus={() => {
            setOpen(true);
            setQuery('');
            setActive(0);
          }}
          onChange={(event) => {
            setQuery(event.target.value);
            setActive(0);
            setOpen(true);
          }}
          onBlur={(event) => {
            if (!root.current?.contains(event.relatedTarget as Node))
              setOpen(false);
          }}
          onKeyDown={(event) => {
            if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
              event.preventDefault();
              setOpen(true);
              setActive((index) =>
                Math.max(
                  0,
                  Math.min(
                    filtered.length - 1,
                    index + (event.key === 'ArrowDown' ? 1 : -1),
                  ),
                ),
              );
            }
            if (event.key === 'Enter' && open) {
              event.preventDefault();
              if (filtered[active]) choose(filtered[active]);
            }
            if (event.key === 'Escape') {
              event.preventDefault();
              setOpen(false);
            }
          }}
        />
        <span className="delivery-select-chevron" aria-hidden="true">
          ⌄
        </span>
      </div>
      <input type="hidden" name={name} value={value} />
      {open && !disabled && (
        <div
          className="delivery-select-menu"
          role="listbox"
          id={id + '-list'}
          aria-label={label + ' options'}
        >
          {filtered.length ? (
            filtered.map((option, index) => (
              <button
                type="button"
                role="option"
                aria-selected={option.value === value}
                id={id + '-option-' + index}
                key={option.value}
                tabIndex={-1}
                className={index === active ? 'active' : ''}
                onPointerDown={(event) => event.preventDefault()}
                onClick={() => choose(option)}
                onMouseEnter={() => setActive(index)}
              >
                <span>{option.label}</span>
                {option.value === value && <span aria-hidden="true">✓</span>}
              </button>
            ))
          ) : (
            <p role="status">No matching areas</p>
          )}
        </div>
      )}
    </div>
  );
}
