'use client';
import { useEffect, useRef, useState } from 'react';
import {
  addressSchema,
  deliveryRequest,
  type DeliveryAddress,
} from '@/lib/delivery-location';
import {
  loadMaps,
  markerPosition,
  type DeliveryMapInstance,
  type DeliveryMarker,
  type MapListener,
  type MapsSdk,
  type Position,
} from '@/lib/maps-loader';
export default function DeliveryMap({
  coordinates,
  revision,
  disabled,
  onSelect,
  onResolving,
}: {
  coordinates: Position | null;
  revision: number;
  disabled: boolean;
  onSelect: (address: DeliveryAddress) => void;
  onResolving: (resolving: boolean) => void;
}) {
  const element = useRef<HTMLDivElement>(null),
    map = useRef<DeliveryMapInstance | null>(null),
    marker = useRef<DeliveryMarker | null>(null);
  const sdk = useRef<MapsSdk | null>(null),
    listeners = useRef<MapListener[]>([]),
    sequence = useRef(0);
  const callback = useRef(onSelect),
    blocked = useRef(disabled);
  callback.current = onSelect;
  blocked.current = disabled;
  const [ready, setReady] = useState(false),
    [notice, setNotice] = useState(''),
    [busy, setBusy] = useState(false),
    [attempt, setAttempt] = useState(0);
  useEffect(() => { onResolving(busy); }, [busy, onResolving]);
  function pin(position: Position) {
    if (!map.current || !sdk.current) return;
    if (marker.current) marker.current.position = position;
    else {
      marker.current = new sdk.current.marker.AdvancedMarkerElement({
        position,
        map: map.current,
        gmpDraggable: true,
        title: 'Drag to adjust your delivery location',
      });
      listeners.current.push(
        marker.current.addListener('dragend', () => {
          if (!blocked.current && marker.current)
            void locate(markerPosition(marker.current.position));
        }),
      );
    }
    map.current.panTo(position);
    map.current.setZoom(16);
  }
  async function locate(position: Position) {
    if (blocked.current) return;
    const request = ++sequence.current;
    setBusy(true);
    setNotice('');
    try {
      const address = addressSchema.parse(
        await deliveryRequest('reverse', {
          lat: String(position.lat),
          lon: String(position.lng),
        }),
      );
      if (request === sequence.current) {
        pin(position);
        callback.current(address);
        setNotice('Location selected. Check the address and choose your LGA.');
      }
    } catch {
      if (request === sequence.current)
        setNotice(
          'Could not confirm this location. Try another pin or enter your address manually.',
        );
    } finally {
      if (request === sequence.current) setBusy(false);
    }
  }
  useEffect(() => {
    let alive = true;
    setNotice('');
    loadMaps()
      .then((api) => {
        if (!alive || !element.current) return;
        sdk.current = api;
        map.current = new api.Map(element.current, {
          center: { lat: 9.0765, lng: 7.3986 },
          zoom: 6,
          mapId: 'DEMO_MAP_ID',
          disableDefaultUI: true,
          zoomControl: true,
          gestureHandling: 'cooperative',
        });
        listeners.current.push(
          map.current.addListener('click', (event) => {
            if (event.latLng)
              void locate({ lat: event.latLng.lat(), lng: event.latLng.lng() });
          }),
        );
        setReady(true);
      })
      .catch(() => {
        if (alive)
          setNotice(
            'The map could not load. You can still enter your address manually.',
          );
      });
    return () => {
      alive = false;
      sequence.current++;
      listeners.current.forEach((listener) => listener.remove());
      listeners.current = [];
      if (marker.current) marker.current.map = null;
      marker.current = null;
      map.current = null;
      setReady(false);
    };
  }, [attempt]);
  useEffect(() => {
    sequence.current++;
    setBusy(false);
    if (coordinates && ready) pin(coordinates);
    else if (!coordinates && marker.current) {
      marker.current.map = null;
      marker.current = null;
    }
  }, [coordinates, revision, ready]);
  function gps() {
    if (!navigator.geolocation) {
      setNotice(
        'Your browser does not support location sharing. Pin the map or enter your address.',
      );
      return;
    }
    const request = ++sequence.current;
    setBusy(true);
    setNotice('');
    navigator.geolocation.getCurrentPosition(
      (position) => {
        if (request === sequence.current)
          void locate({
            lat: position.coords.latitude,
            lng: position.coords.longitude,
          });
      },
      (error) => {
        if (request !== sequence.current) return;
        setBusy(false);
        setNotice(
          error.code === 1
            ? 'Location access was denied. Pin the map or enter your address manually.'
            : 'Your location could not be found. Pin the map or enter your address manually.',
        );
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }
  return (
    <div className="delivery-map ui-delivery-map">
      <div className="delivery-map-heading">
        <div>
          <h3>Pin your delivery location</h3>
          <p>Click the map or drag the pin to fine-tune your address.</p>
        </div>
        <button
          type="button"
          disabled={disabled || busy || !ready}
          onClick={gps}
        >
          ⌖ Use my location
        </button>
      </div>
      <div className="delivery-map-canvas">
        <div ref={element} role="region" aria-label="Delivery location map" />
        {!ready && (
          <div className="delivery-map-placeholder">
            {notice ? (
              <>
                <p>{notice}</p>
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => setAttempt((value) => value + 1)}
                >
                  Retry map
                </button>
              </>
            ) : (
              <p>Loading map…</p>
            )}
          </div>
        )}
        {busy && (
          <span className="delivery-map-progress">Finding the address…</span>
        )}
      </div>
      <p role="status" className="delivery-help">
        {ready
          ? notice ||
            (coordinates
              ? 'Location pinned. You can still edit your delivery details.'
              : 'Select a location on the map, or keep entering your address manually.')
          : ''}
      </p>
    </div>
  );
}
