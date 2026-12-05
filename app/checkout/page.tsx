"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { motion } from "framer-motion";
import { Navbar } from "@/components/common/Navbar";
import { Footer } from "@/components/common/Footer";
import { useCartStore } from "@/store/useCartStore";
import { useAuthStore } from "@/store/useAuthStore";
import { calculateOrderTotals } from "@/lib/utils/pricing";
import { formatPrice } from "@/lib/utils/validators";
import axios from "axios";

const checkoutSchema = z.object({
  name: z.string().min(2, "Name is required"),
  phone: z.string().regex(/^\d{10}$/, "Valid 10-digit phone number required"),
  street: z.string().min(5, "Street address is required"),
  city: z.string().min(2, "City is required"),
  state: z.string().min(2, "State is required"),
  pincode: z.string().regex(/^\d{6}$/, "Valid 6-digit pincode required"),
  orderNotes: z.string().optional(),
});

type CheckoutFormData = z.infer<typeof checkoutSchema>;

export default function CheckoutPage() {
  const router = useRouter();
  const { items, getTotalPrice, clearCart } = useCartStore();
  const { user, token } = useAuthStore();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [saveAddress, setSaveAddress] = useState(true);
  const [selectedAddress, setSelectedAddress] = useState<string>("new");

  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<{
    code: string;
    discount: number;
    description: string;
  } | null>(null);
  const [couponMessage, setCouponMessage] = useState("");
  const [couponError, setCouponError] = useState("");
  const [couponBusy, setCouponBusy] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CheckoutFormData>({
    resolver: zodResolver(checkoutSchema),
    defaultValues: {
      name: "",
      phone: "",
      street: "",
      city: "",
      state: "",
      pincode: "",
      orderNotes: "",
    },
  });

  const addresses = user?.addresses || [];

  useEffect(() => {
    if (!user) return;

    const defaultAddress =
      addresses.find((address) => address.isDefault) || addresses[0];

    reset({
      name: defaultAddress?.name || user.name || "",
      phone: defaultAddress?.phone || "",
      street: defaultAddress?.street || "",
      city: defaultAddress?.city || "",
      state: defaultAddress?.state || "",
      pincode: defaultAddress?.pincode || "",
      orderNotes: "",
    });

    if (defaultAddress) setSelectedAddress(defaultAddress.street);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?._id, addresses.length]);

  const applySavedAddress = (value: string) => {
    setSelectedAddress(value);

    if (value === "new") {
      reset({
        name: user?.name || "",
        phone: "",
        street: "",
        city: "",
        state: "",
        pincode: "",
        orderNotes: "",
      });
      return;
    }

    const address = addresses.find((item) => item.street === value);
    if (!address) return;

    reset({
      name: address.name || user?.name || "",
      phone: address.phone || "",
      street: address.street,
      city: address.city,
      state: address.state,
      pincode: address.pincode,
      orderNotes: "",
    });
  };

  if (!user || !token) {
    return (
      <main className="min-h-screen bg-white dark:bg-black">
        <Navbar />
        <div className="pt-24 pb-20 container-custom text-center">
          <p className="mb-4">Please log in to checkout</p>
          <Link href="/login" className="btn-primary">
            Go to login
          </Link>
        </div>
        <Footer />
      </main>
    );
  }

  if (items.length === 0) {
    return (
      <main className="min-h-screen bg-white dark:bg-black">
        <Navbar />
        <div className="pt-24 pb-20 container-custom text-center">
          <p className="mb-4">Your cart is empty</p>
          <Link href="/products" className="btn-primary">
            Continue shopping
          </Link>
        </div>
        <Footer />
      </main>
    );
  }

  const totalPrice = getTotalPrice();
  const { discount, shippingCost, tax, total: finalTotal } =
    calculateOrderTotals(totalPrice, appliedCoupon?.discount || 0);

  const handleApplyCoupon = async () => {
    setCouponError("");
    setCouponMessage("");

    if (!couponInput.trim()) {
      setCouponError("Enter a coupon code");
      return;
    }

    setCouponBusy(true);

    try {
      const response = await axios.post("/api/coupons/validate", {
        code: couponInput.trim(),
        subtotal: totalPrice,
      });

      setAppliedCoupon({
        code: response.data.coupon.code,
        discount: response.data.discount,
        description: response.data.coupon.description,
      });
      setCouponMessage(response.data.message);
      setCouponInput("");
    } catch (err: any) {
      setAppliedCoupon(null);
      setCouponError(err.response?.data?.message || "Could not apply this coupon");
    } finally {
      setCouponBusy(false);
    }
  };

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null);
    setCouponMessage("");
    setCouponError("");
    setCouponInput("");
  };

  const onSubmit = async (data: CheckoutFormData) => {
    setLoading(true);
    setError("");

    try {
      const orderData = {
        products: items.map((item) => ({
          product: item.productId,
          quantity: item.quantity,
          size: item.size || "",
          color: item.color || "",
        })),
        shippingAddress: {
          name: data.name,
          phone: data.phone,
          street: data.street,
          city: data.city,
          state: data.state,
          pincode: data.pincode,
          country: "India",
        },
        orderNotes: data.orderNotes,
        couponCode: appliedCoupon?.code,
        saveAddress,
      };

      const response = await axios.post("/api/orders", orderData, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (response.data.success) {
        const orderId = response.data.data?._id;
        clearCart();
        router.push(
          orderId ? `/dashboard/orders/${orderId}?placed=true` : "/dashboard"
        );
      } else {
        setError(response.data.message || "Order creation failed");
      }
    } catch (err: any) {
      setError(
        err.response?.data?.message || "Failed to create order. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-white dark:bg-black">
      <Navbar />

      <div className="pt-24 pb-20">
        <div className="container-custom">
          <nav className="mb-4 flex items-center gap-2 text-sm text-gray-500">
            <Link href="/cart" className="hover:text-black dark:hover:text-white">
              Cart
            </Link>
            <span>/</span>
            <span className="text-black dark:text-white">Checkout</span>
          </nav>

          <h1 className="text-heading-lg mb-10">Checkout</h1>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              className="lg:col-span-2"
            >
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
                {error && (
                  <div className="bg-red-100 dark:bg-red-900/20 text-red-600 dark:text-red-400 p-4 rounded-xl text-sm">
                    {error}
                  </div>
                )}

                {addresses.length > 0 && (
                  <div>
                    <h2 className="text-xl font-bold mb-3">Delivery address</h2>
                    <div className="grid gap-3">
                      {addresses.map((address) => (
                        <label
                          key={address.street}
                          className={`flex gap-3 p-4 rounded-xl border cursor-pointer text-sm ${
                            selectedAddress === address.street
                              ? "border-black dark:border-white"
                              : "border-gray-300 dark:border-gray-700"
                          }`}
                        >
                          <input
                            type="radio"
                            name="saved-address"
                            checked={selectedAddress === address.street}
                            onChange={() => applySavedAddress(address.street)}
                            className="mt-1"
                          />
                          <span>
                            <span className="font-semibold block">
                              {address.name || user.name}
                              {address.phone ? ` · ${address.phone}` : ""}
                            </span>
                            <span className="text-gray-500">
                              {address.street}, {address.city}, {address.state} -{" "}
                              {address.pincode}
                            </span>
                          </span>
                        </label>
                      ))}

                      <label
                        className={`flex gap-3 p-4 rounded-xl border cursor-pointer text-sm ${
                          selectedAddress === "new"
                            ? "border-black dark:border-white"
                            : "border-gray-300 dark:border-gray-700"
                        }`}
                      >
                        <input
                          type="radio"
                          name="saved-address"
                          checked={selectedAddress === "new"}
                          onChange={() => applySavedAddress("new")}
                          className="mt-1"
                        />
                        <span className="font-semibold">Add a new address</span>
                      </label>
                    </div>
                  </div>
                )}

                <h2 className="text-xl font-bold">
                  {addresses.length > 0 ? "Address details" : "Shipping information"}
                </h2>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-semibold mb-2">Full name</label>
                    <input
                      {...register("name")}
                      type="text"
                      placeholder="Rahul Sharma"
                      className="w-full px-4 py-3 rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900"
                    />
                    {errors.name && (
                      <p className="text-red-600 text-sm mt-1">{errors.name.message}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-semibold mb-2">Phone number</label>
                    <input
                      {...register("phone")}
                      type="tel"
                      placeholder="9876543210"
                      className="w-full px-4 py-3 rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900"
                    />
                    {errors.phone && (
                      <p className="text-red-600 text-sm mt-1">{errors.phone.message}</p>
                    )}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-semibold mb-2">
                    Street address (house no, building, area)
                  </label>
                  <input
                    {...register("street")}
                    type="text"
                    placeholder="12, MG Road, near metro station"
                    className="w-full px-4 py-3 rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900"
                  />
                  {errors.street && (
                    <p className="text-red-600 text-sm mt-1">{errors.street.message}</p>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-semibold mb-2">City</label>
                    <input
                      {...register("city")}
                      type="text"
                      placeholder="New Delhi"
                      className="w-full px-4 py-3 rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900"
                    />
                    {errors.city && (
                      <p className="text-red-600 text-sm mt-1">{errors.city.message}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-semibold mb-2">State</label>
                    <input
                      {...register("state")}
                      type="text"
                      placeholder="Delhi"
                      className="w-full px-4 py-3 rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900"
                    />
                    {errors.state && (
                      <p className="text-red-600 text-sm mt-1">{errors.state.message}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-semibold mb-2">Pincode</label>
                    <input
                      {...register("pincode")}
                      type="text"
                      inputMode="numeric"
                      placeholder="110001"
                      className="w-full px-4 py-3 rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900"
                    />
                    {errors.pincode && (
                      <p className="text-red-600 text-sm mt-1">{errors.pincode.message}</p>
                    )}
                  </div>
                </div>

                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={saveAddress}
                    onChange={(event) => setSaveAddress(event.target.checked)}
                  />
                  Save this address for next time
                </label>

                <div>
                  <label className="block text-sm font-semibold mb-2">
                    Order notes (optional)
                  </label>
                  <textarea
                    {...register("orderNotes")}
                    placeholder="Delivery instructions, landmark, etc."
                    rows={3}
                    className="w-full px-4 py-3 rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900"
                  />
                </div>

                <div className="p-4 rounded-xl bg-gray-100 dark:bg-gray-900">
                  <p className="font-semibold">Cash on delivery</p>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                    Pay in cash or UPI when the order reaches you. No advance payment
                    needed.
                  </p>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-4 rounded-xl bg-black text-white dark:bg-white dark:text-black font-bold text-lg hover:opacity-90 transition disabled:opacity-50"
                >
                  {loading ? "Placing order..." : `Place order · ${formatPrice(finalTotal)}`}
                </button>
              </form>
            </motion.div>

            {/* Summary */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="bg-white dark:bg-gray-950 rounded-2xl p-6 h-fit shadow-xl border border-gray-200 dark:border-gray-800 sticky top-24"
            >
              <h2 className="text-lg font-bold mb-5">Order summary</h2>

              <div className="space-y-3 mb-5 max-h-64 overflow-y-auto">
                {items.map((item, index) => (
                  <div key={index} className="flex justify-between gap-3 text-sm">
                    <span>
                      {item.product.name} × {item.quantity}
                      <span className="block text-xs text-gray-500">
                        {[item.size ? `Size ${item.size}` : "", item.color]
                          .filter(Boolean)
                          .join(" · ")}
                      </span>
                    </span>
                    <span className="font-semibold shrink-0">
                      {formatPrice(
                        (item.product.discountPrice || item.product.price) *
                          item.quantity
                      )}
                    </span>
                  </div>
                ))}
              </div>

              <div className="mb-5">
                {appliedCoupon ? (
                  <div className="flex items-center justify-between gap-2 p-3 rounded-xl bg-green-100 dark:bg-green-900/20">
                    <div>
                      <p className="text-sm font-semibold text-green-700 dark:text-green-400">
                        {appliedCoupon.code} applied
                      </p>
                      <p className="text-xs text-gray-600 dark:text-gray-400">
                        {appliedCoupon.description}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleRemoveCoupon}
                      className="text-xs font-semibold underline"
                    >
                      Remove
                    </button>
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <input
                      value={couponInput}
                      onChange={(event) => setCouponInput(event.target.value)}
                      placeholder="Coupon code"
                      className="flex-1 px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-sm uppercase"
                    />
                    <button
                      type="button"
                      onClick={handleApplyCoupon}
                      disabled={couponBusy}
                      className="px-4 py-2 rounded-lg bg-black text-white dark:bg-white dark:text-black text-sm font-semibold disabled:opacity-50"
                    >
                      {couponBusy ? "..." : "Apply"}
                    </button>
                  </div>
                )}

                {couponError && (
                  <p className="text-xs text-red-600 mt-2">{couponError}</p>
                )}
                {couponMessage && !couponError && (
                  <p className="text-xs text-green-600 mt-2">{couponMessage}</p>
                )}
              </div>

              <div className="space-y-3 pb-5 border-b border-gray-200 dark:border-gray-800 text-sm">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span className="font-semibold">{formatPrice(totalPrice)}</span>
                </div>
                {discount > 0 && (
                  <div className="flex justify-between text-green-600 dark:text-green-400">
                    <span>Discount</span>
                    <span className="font-semibold">-{formatPrice(discount)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span>Shipping</span>
                  <span className="font-semibold">
                    {shippingCost === 0 ? (
                      <span className="text-green-600 dark:text-green-400">FREE</span>
                    ) : (
                      formatPrice(shippingCost)
                    )}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Tax (5%)</span>
                  <span className="font-semibold">{formatPrice(tax)}</span>
                </div>
              </div>

              <div className="flex justify-between mt-5">
                <span className="text-lg font-bold">Total</span>
                <span className="text-2xl font-black">{formatPrice(finalTotal)}</span>
              </div>

              <p className="text-xs text-gray-500 mt-4">
                By placing the order you agree to our{" "}
                <Link href="/terms" className="underline">
                  terms
                </Link>{" "}
                and{" "}
                <Link href="/returns" className="underline">
                  return policy
                </Link>
                .
              </p>
            </motion.div>
          </div>
        </div>
      </div>

      <Footer />
    </main>
  );
}
