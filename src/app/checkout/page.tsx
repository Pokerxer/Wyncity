import CheckoutForm from '@/components/checkout-form';
import { isDemo } from '@/lib/drinks';
import { requireCheckoutPage } from '@/lib/checkout-customer';
export const dynamic = 'force-dynamic';
export default async function CheckoutPage() {
  await requireCheckoutPage('/checkout');
  return <CheckoutForm demo={isDemo()} />;
}
