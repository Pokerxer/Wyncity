export type Variant = {
  id: string;
  label: string;
  sellingPrice: number;
  availableStock: number;
  maxOrderQuantity: number;
};
export type Offer = {
  id: string;
  name: string;
  shortDescription: string;
  description?: string;
  beverageType: string;
  origin: string;
  flavorNotes?: string[];
  abv: number;
  alcoholic: boolean;
  sellingPrice: number | null;
  baseSellingPrice: number | null;
  availableStock: number;
  availability: boolean;
  requiresVariant: boolean;
  variants: Variant[];
  images: { url: string; alt: string }[];
};
export type CartLine = {
  imageUrl?: string;
  subProductId: string;
  sizeId?: string;
  name: string;
  label: string;
  price: number;
  quantity: number;
  maximum: number;
  alcoholic: boolean;
};
export type Quote = import('zod').infer<
  typeof import('./checkout-contract').quoteSchema
>;
export type Checkout = {
  id: string;
  status: string;
  attempt?: string;
  total?: number;
  authorizationUrl?: string | null;
  orderNumber?: string;
  orderStatus?: string;
  paymentStatus?: string;
};
export type Store = { name: string; slug: string };
export const naira = (amount: number, fractionDigits = 0) =>
  new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: 'NGN',
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  }).format(amount);
