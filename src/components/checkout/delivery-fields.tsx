'use client';
import { useEffect, useRef, useState } from 'react';
import { z } from 'zod';
import {
  deliveryRequest,
  matchState,
  states,
  type DeliveryAddress,
} from '@/lib/delivery-location';
import AddressSearch from './address-search';
import DeliveryMap from './delivery-map';
import SearchableSelect from './searchable-select';
export default function DeliveryFields({
  disabled,
  onChange,
}: {
  disabled: boolean;
  onChange: () => void;
}) {
  const [mapResolving, setMapResolving] = useState(false),
    [addressResolving, setAddressResolving] = useState(false);
  const [address, setAddress] = useState(''),
    [city, setCity] = useState(''),
    [state, setState] = useState(''),
    [lga, setLga] = useState('');
  const [postcode, setPostcode] = useState(''),
    [location, setLocation] = useState<{ lat: number; lng: number } | null>(
      null,
    );
  const [revision, setRevision] = useState(0),
    [lgas, setLgas] = useState<string[]>([]),
    [loading, setLoading] = useState(false),
    [notice, setNotice] = useState('');
  const stateRef = useRef(state);
  stateRef.current = state;
  useEffect(() => {
    setLgas([]);
    setLga('');
    setNotice('');
    if (!state) return;
    const abort = new AbortController();
    setLoading(true);
    deliveryRequest('lgas', { state }, abort.signal)
      .then((data) => {
        if (!abort.signal.aborted && stateRef.current === state) {
          const areas = z.array(z.string()).parse(data);
          setLgas(areas);
          if (!areas.length)
            setNotice('No areas are available. Enter your city manually.');
        }
      })
      .catch(() => {
        if (!abort.signal.aborted)
          setNotice(
            'Area lookup is unavailable. Your city and state can still be used for delivery.',
          );
      })
      .finally(() => {
        if (!abort.signal.aborted) setLoading(false);
      });
    return () => abort.abort();
  }, [state]);
  function edited() {
    setLocation(null);
    setPostcode('');
    setRevision((value) => value + 1);
    onChange();
  }
  function selected(details: DeliveryAddress) {
    setAddress(details.formatted || details.street);
    setCity(details.city);
    setState(matchState(details.state));
    setPostcode(details.postcode);
    setLocation({ lat: details.lat, lng: details.lon });
    onChange();
  }
  return (
    <div className="delivery-fields ui-delivery-fields">
      <input
        type="hidden"
        name="deliveryLookupPending"
        value={mapResolving || addressResolving ? '1' : ''}
      />
      <AddressSearch
        value={address}
        revision={revision}
        disabled={disabled}
        onChange={(value) => {
          setAddress(value);
          edited();
        }}
        onSelect={selected}
        onResolving={setAddressResolving}
      />
      <DeliveryMap
        coordinates={location}
        revision={revision}
        disabled={disabled}
        onSelect={selected}
        onResolving={setMapResolving}
      />
      <div className="form-grid ui-form-grid">
        <label>
          City
          <input
            name="city"
            value={city}
            required
            maxLength={100}
            autoComplete="address-level2"
            onChange={(event) => {
              setCity(event.target.value);
              edited();
            }}
          />
        </label>
        <SearchableSelect
          name="state"
          label="State"
          value={state}
          options={states.map((value) => ({
            value,
            label: value === 'FCT' ? 'FCT · Abuja' : value,
          }))}
          onChange={(value) => {
            setState(value);
            edited();
          }}
          disabled={disabled}
          placeholder="Search or choose a state"
        />
        <div className="full">
          <SearchableSelect
            name="lga"
            label="Local Government Area (LGA)"
            value={lga}
            options={lgas.map((value) => ({ value, label: value }))}
            onChange={(value) => {
              setLga(value);
              setRevision((revision) => revision + 1);
              onChange();
            }}
            disabled={disabled || !state || loading || !lgas.length}
            placeholder={
              !state
                ? 'Choose a state first'
                : loading
                  ? 'Loading areas…'
                  : 'Search or choose your LGA'
            }
          />
          <p className="delivery-help" role="status">
            {notice ||
              'Choose your LGA to help the store confirm your delivery area.'}
          </p>
        </div>
      </div>
      <input type="hidden" name="postalCode" value={postcode} />
      <input type="hidden" name="latitude" value={location?.lat ?? ''} />
      <input type="hidden" name="longitude" value={location?.lng ?? ''} />
    </div>
  );
}
