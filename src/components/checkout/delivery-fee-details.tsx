import type { Quote } from '@/lib/types';
export default function DeliveryFeeDetails({
  shipping,
}: {
  shipping: Quote['shipping'];
}) {
  if (!shipping || shipping.source === 'pickup') return null;
  return (
    <p className="delivery-help" aria-live="polite">
      {shipping.source === 'google' && shipping.distanceKm !== undefined
        ? `${shipping.distanceKm} km by road from the store`
        : shipping.source === 'zone'
          ? 'Area estimate · Based on your State and LGA'
          : ''}
      {shipping.deliveryDaysMin !== undefined &&
        shipping.deliveryDaysMax !== undefined &&
        ` · Estimated ${shipping.deliveryDaysMin}–${shipping.deliveryDaysMax} business days`}
    </p>
  );
}
