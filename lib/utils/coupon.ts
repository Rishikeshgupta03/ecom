import Coupon, { ICoupon } from "@/lib/db/models/Coupon";

export interface CouponResult {
  valid: boolean;
  message: string;
  discount: number;
  coupon?: {
    code: string;
    description: string;
    discountType: "percentage" | "fixed";
    discount: number;
  };
}

export function calculateCouponDiscount(
  coupon: ICoupon,
  subtotal: number
): number {
  const raw =
    coupon.discountType === "percentage"
      ? Math.round((subtotal * coupon.discount) / 100)
      : coupon.discount;

  return Math.min(Math.max(0, raw), Math.max(0, subtotal));
}

/**
 * Looks up a coupon and checks every rule (active, expiry, usage limit, minimum
 * amount). Only a valid coupon returns a discount; the orders API calls this
 * itself so a tampered client can never invent a discount.
 */
export async function validateCoupon(
  code: string,
  subtotal: number
): Promise<CouponResult> {
  const normalized = (code || "").trim().toUpperCase();

  if (!normalized) {
    return { valid: false, message: "Enter a coupon code", discount: 0 };
  }

  const coupon = await Coupon.findOne({ code: normalized });

  if (!coupon || !coupon.active) {
    return { valid: false, message: "Invalid coupon code", discount: 0 };
  }

  if (coupon.expiryDate && new Date(coupon.expiryDate) < new Date()) {
    return { valid: false, message: "This coupon has expired", discount: 0 };
  }

  if (coupon.maxUses && coupon.usedCount >= coupon.maxUses) {
    return {
      valid: false,
      message: "This coupon has reached its usage limit",
      discount: 0,
    };
  }

  if (subtotal < coupon.minAmount) {
    return {
      valid: false,
      message: `This coupon needs a minimum order of ₹${coupon.minAmount}`,
      discount: 0,
    };
  }

  return {
    valid: true,
    message: `Coupon ${coupon.code} applied`,
    discount: calculateCouponDiscount(coupon, subtotal),
    coupon: {
      code: coupon.code,
      description: coupon.description,
      discountType: coupon.discountType,
      discount: coupon.discount,
    },
  };
}
