'use client';
import { useEffect, useId, useRef, useState } from 'react';
import {
  addressSchema,
  deliveryRequest,
  predictionsSchema,
  type DeliveryAddress,
  type Prediction,
} from '@/lib/delivery-location';
export default function AddressSearch({
  value,
  revision,
  disabled,
  onChange,
  onSelect,
  onResolving,
}: {
  value: string;
  revision: number;
  disabled: boolean;
  onChange: (value: string) => void;
  onSelect: (address: DeliveryAddress) => void;
  onResolving: (resolving: boolean) => void;
}) {
  const [resolving, setResolving] = useState(false);
  useEffect(() => {
    onResolving(resolving);
  }, [resolving, onResolving]);
  const id = useId(),
    sequence = useRef(0),
    root = useRef<HTMLDivElement>(null);
  const [options, setOptions] = useState<Prediction[]>([]),
    [notice, setNotice] = useState(''),
    [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false),
    [active, setActive] = useState(0);
  useEffect(() => {
    sequence.current++;
    setResolving(false);
  }, [revision]);
  useEffect(() => {
    const request = ++sequence.current,
      abort = new AbortController();
    setOptions([]);
    setNotice('');
    setLoading(false);
    if (!open || disabled || value.trim().length < 3) return;
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const data = predictionsSchema.parse(
          await deliveryRequest(
            'autocomplete',
            { input: value.trim() },
            abort.signal,
          ),
        );
        if (request === sequence.current) {
          setOptions(data);
          setActive(0);
          if (!data.length)
            setNotice('No matches. You can enter the address manually.');
        }
      } catch {
        if (!abort.signal.aborted && request === sequence.current)
          setNotice(
            'Address suggestions are unavailable. Enter your address manually.',
          );
      } finally {
        if (request === sequence.current) setLoading(false);
      }
    }, 400);
    return () => {
      clearTimeout(timer);
      abort.abort();
    };
  }, [value, open, disabled]);
  async function select(option: Prediction) {
    setResolving(true);
    const request = ++sequence.current;
    setLoading(true);
    setNotice('');
    try {
      const address = addressSchema.parse(
        await deliveryRequest('details', { place_id: option.place_id }),
      );
      if (request === sequence.current) {
        onSelect(address);
        setOpen(false);
        setOptions([]);
      }
    } catch {
      if (request === sequence.current)
        setNotice(
          'This location could not be confirmed. Enter the address manually.',
        );
    } finally {
      if (request === sequence.current) {
        setLoading(false);
        setResolving(false);
      }
    }
  }
  return (
    <div
      ref={root}
      className="delivery-address-search ui-delivery-address-search"
    >
      <label htmlFor={id}>Street address</label>
      <input
        id={id}
        name="address"
        role="combobox"
        aria-expanded={open && options.length > 0}
        aria-controls={id + '-suggestions'}
        aria-autocomplete="list"
        aria-activedescendant={
          open && options[active] ? id + '-option-' + active : undefined
        }
        value={value}
        disabled={disabled}
        required
        maxLength={300}
        autoComplete="street-address"
        placeholder="Search a street, estate or landmark"
        onFocus={() => setOpen(true)}
        onBlur={(event) => {
          if (!root.current?.contains(event.relatedTarget as Node)) {
            if (resolving) {
              setOptions([]);
            } else {
              sequence.current++;
              setOpen(false);
            }
          }
        }}
        onChange={(event) => {
          sequence.current++;
          setResolving(false);
          onChange(event.target.value);
          setOpen(true);
        }}
        onKeyDown={(event) => {
          if (open && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
            event.preventDefault();
            setActive((index) =>
              Math.max(
                0,
                Math.min(
                  options.length - 1,
                  index + (event.key === 'ArrowDown' ? 1 : -1),
                ),
              ),
            );
          }
          if (event.key === 'Enter' && open && options[active]) {
            event.preventDefault();
            void select(options[active]);
          }
          if (event.key === 'Escape') {
            event.preventDefault();
            sequence.current++;
            setResolving(false);
            setOpen(false);
          }
        }}
      />
      {open && options.length > 0 && (
        <div
          className="delivery-address-suggestions"
          role="listbox"
          id={id + '-suggestions'}
          aria-label="Address suggestions"
        >
          {options.map((option, index) => (
            <button
              type="button"
              role="option"
              aria-selected={index === active}
              id={id + '-option-' + index}
              key={option.place_id}
              tabIndex={-1}
              onPointerDown={(event) => event.preventDefault()}
              onClick={() => void select(option)}
            >
              <strong>{option.structured_formatting.main_text}</strong>
              <small>
                {option.structured_formatting.secondary_text ||
                  option.description}
              </small>
            </button>
          ))}
          <p className="maps-attribution">Powered by Google</p>
        </div>
      )}
      <p className="delivery-help" role="status">
        {loading
          ? 'Finding your address…'
          : notice ||
            'Search for an address, pin it below, or enter it manually.'}
      </p>
    </div>
  );
}
