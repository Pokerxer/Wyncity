import PaymentStatus from '@/components/payment-status';
import { isDemo } from '@/lib/drinks';
import { requireCheckoutPage } from '@/lib/checkout-customer';
export const dynamic = 'force-dynamic';
export default async function ReturnPage() {
  await requireCheckoutPage('/checkout/return');
  return <PaymentStatus demo={isDemo()} />;
}
