export type Position = { lat: number; lng: number };
export type LatLng = { lat: () => number; lng: () => number };
export type MapListener = { remove: () => void };
export interface DeliveryMapInstance {
  panTo(position: Position): void;
  setZoom(zoom: number): void;
  addListener(
    event: 'click',
    callback: (event: { latLng?: LatLng }) => void,
  ): MapListener;
}
export interface DeliveryMarker {
  position: Position | LatLng;
  map: DeliveryMapInstance | null;
  addListener(event: 'dragend', callback: () => void): MapListener;
}
export type MapsSdk = {
  Map: new (
    element: HTMLElement,
    options: Record<string, unknown>,
  ) => DeliveryMapInstance;
  marker: {
    AdvancedMarkerElement: new (
      options: Record<string, unknown>,
    ) => DeliveryMarker;
  };
};
type MapWindow = Window & {
  google?: { maps: MapsSdk };
  __wynMapsReady?: () => void;
};
let pending: Promise<MapsSdk> | null = null;
export function loadMaps(): Promise<MapsSdk> {
  const target = window as MapWindow;
  if (target.google?.maps?.marker?.AdvancedMarkerElement)
    return Promise.resolve(target.google.maps);
  if (pending) return pending;
  pending = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    const fail = () => {
      clearTimeout(timer);
      script.remove();
      delete target.__wynMapsReady;
      pending = null;
      reject(
        new Error(
          'The map could not load. You can enter your address manually.',
        ),
      );
    };
    const timer = setTimeout(fail, 12000);
    target.__wynMapsReady = () => {
      if (!target.google?.maps?.marker?.AdvancedMarkerElement) {
        fail();
        return;
      }
      clearTimeout(timer);
      delete target.__wynMapsReady;
      resolve(target.google.maps);
    };
    script.src = '/api/delivery/maps-script';
    script.async = true;
    script.onerror = fail;
    document.head.appendChild(script);
  });
  return pending;
}
export function markerPosition(position: Position | LatLng): Position {
  return typeof position.lat === 'function'
    ? { lat: position.lat(), lng: (position as LatLng).lng() }
    : (position as Position);
}
