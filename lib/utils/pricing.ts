/**
 * Single source of truth for order maths.
 * Used by both the checkout UI (display) and the orders API (what is actually saved),
 * so the amount the customer sees always matches the amount stored.
 */

export const FREE_SHIPPING_THRESHOLD = 500;
export const SHIPPING_FEE = 50;
export const TAX_RATE = 0.05;

export interface OrderTotals {
  subtotal: number;
  discount: number;
  shippingCost: number;
  tax: number;
  total: number;
}

export function calculateOrderTotals(
  subtotal: number,
  discount = 0
): OrderTotals {
  const safeSubtotal = Math.max(0, Math.round(subtotal));
  const safeDiscount = Math.min(
    safeSubtotal,
    Math.max(0, Math.round(discount))
  );
  const payable = safeSubtotal - safeDiscount;
  const shippingCost = payable > FREE_SHIPPING_THRESHOLD ? 0 : SHIPPING_FEE;
  const tax = Math.round(payable * TAX_RATE);

  return {
    subtotal: safeSubtotal,
    discount: safeDiscount,
    shippingCost,
    tax,
    total: payable + shippingCost + tax,
  };
}
