"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useParams } from "next/navigation";
import axios from "axios";
import { Download, Truck, CheckCircle2 } from "lucide-react";
import { Navbar } from "@/components/common/Navbar";
import { Footer } from "@/components/common/Footer";
import { useAuthStore } from "@/store/useAuthStore";
import { formatPrice } from "@/lib/utils/validators";

interface OrderItem {
  product?: {
    _id?: string;
    name?: string;
    slug?: string;
    images?: string[];
  } | null;
  name?: string;
  image?: string;
  size?: string;
  color?: string;
  quantity: number;
  price: number;
}

interface OrderDetail {
  _id: string;
  invoiceNumber?: string;
  orderStatus: string;
  paymentMethod: string;
  createdAt: string;
  orderNotes: string;
  subtotal: number;
  discount: number;
  couponCode: string;
  shippingCost: number;
  tax: number;
  totalAmount: number;
  statusHistory?: Array<{ status: string; changedAt: string }>;
  tracking?: { courier?: string; number?: string };
  returnRequest?: {
    status: "none" | "requested" | "approved" | "rejected" | "completed";
    type: "return" | "exchange" | "";
    reason: string;
    comment: string;
    adminNote: string;
  };
  shippingAddress?: {
    name?: string;
    phone?: string;
    street?: string;
    city?: string;
    state?: string;
    pincode?: string;
    country?: string;
  };
  products: OrderItem[];
}

const steps = ["pending", "confirmed", "shipped", "delivered"];

const statusStyles: Record<string, string> = {
  pending:
    "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400",
  confirmed: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400",
  shipped:
    "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400",
  delivered:
    "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400",
  cancelled: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400",
};

const RETURN_REASONS = [
  "Wrong size - need a different size",
  "Shoe does not fit well",
  "Received a damaged or defective pair",
  "Received the wrong product",
  "Product is different from the photos",
  "Changed my mind",
];

export default function OrderDetailPage() {
  const params = useParams();
  const id = params.id as string;
  const { user, token } = useAuthStore();

  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [placed, setPlaced] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const [returnOpen, setReturnOpen] = useState(false);
  const [returnType, setReturnType] = useState<"return" | "exchange">("exchange");
  const [returnReason, setReturnReason] = useState(RETURN_REASONS[0]);
  const [returnComment, setReturnComment] = useState("");
  const [returnBusy, setReturnBusy] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined") {
      setPlaced(new URLSearchParams(window.location.search).get("placed") === "true");
    }
  }, []);

  const fetchOrder = useCallback(async () => {
    if (!token) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");

    try {
      const response = await axios.get(`/api/orders/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setOrder(response.data.data);
    } catch (err: any) {
      setError(err.response?.data?.message || "Could not load this order.");
    } finally {
      setLoading(false);
    }
  }, [id, token]);

  useEffect(() => {
    fetchOrder();
  }, [fetchOrder]);

  const downloadInvoice = async () => {
    if (!order) return;

    setDownloading(true);

    try {
      const { downloadInvoice: generateInvoice } = await import(
        "@/lib/utils/invoice"
      );

      await generateInvoice(
        {
          _id: order._id,
          invoiceNumber: order.invoiceNumber,
          createdAt: order.createdAt,
          orderStatus: order.orderStatus,
          paymentMethod: order.paymentMethod,
          subtotal: order.subtotal,
          discount: order.discount,
          couponCode: order.couponCode,
          shippingCost: order.shippingCost,
          tax: order.tax,
          totalAmount: order.totalAmount,
          orderNotes: order.orderNotes,
          shippingAddress: order.shippingAddress,
          items: order.products.map((item) => ({
            name: item.name || item.product?.name || "Removed product",
            size: item.size,
            color: item.color,
            quantity: item.quantity,
            price: item.price,
          })),
        },
        { name: user?.name, email: user?.email }
      );
    } catch (err) {
      console.error("Invoice generation failed:", err);
    } finally {
      setDownloading(false);
    }
  };

  const cancelOrder = async () => {
    if (
      !window.confirm("Cancel this order? Reserved stock will be released.")
    ) {
      return;
    }

    setCancelling(true);
    setError("");

    try {
      await axios.patch(
        `/api/orders/${id}`,
        { action: "cancel" },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      await fetchOrder();
      setNotice("Order cancelled.");
    } catch (err: any) {
      setError(err.response?.data?.message || "Could not cancel this order.");
    } finally {
      setCancelling(false);
    }
  };

  const submitReturn = async (event: React.FormEvent) => {
    event.preventDefault();
    setReturnBusy(true);
    setError("");
    setNotice("");

    try {
      const response = await axios.patch(
        `/api/orders/${id}`,
        {
          action: "request-return",
          type: returnType,
          reason: returnReason,
          comment: returnComment,
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setNotice(response.data.message || "Request sent.");
      setReturnOpen(false);
      await fetchOrder();
    } catch (err: any) {
      setError(err.response?.data?.message || "Could not send this request.");
    } finally {
      setReturnBusy(false);
    }
  };

  if (!user || !token) {
    return (
      <main className="min-h-screen bg-white dark:bg-black">
        <Navbar />
        <div className="pt-24 pb-20 container-custom text-center">
          <p className="mb-4">Please log in to view this order</p>
          <Link href="/login" className="btn-primary">
            Go to login
          </Link>
        </div>
        <Footer />
      </main>
    );
  }

  const currentStep =
    order && order.orderStatus !== "cancelled"
      ? steps.indexOf(order.orderStatus)
      : -1;

  const statusDate = (status: string) =>
    order?.statusHistory?.find((entry) => entry.status === status)?.changedAt;

  const returnStatus = order?.returnRequest?.status || "none";
  const canRequestReturn =
    order?.orderStatus === "delivered" &&
    (returnStatus === "none" || returnStatus === "rejected");

  return (
    <main className="min-h-screen bg-white dark:bg-black">
      <Navbar />

      <div className="pt-24 pb-20">
        <div className="container-custom">
          <Link
            href="/dashboard"
            className="text-sm text-gray-500 hover:underline"
          >
            ← Back to dashboard
          </Link>

          <h1 className="text-heading-lg mt-4 mb-8">Order details</h1>

          {placed && (
            <div className="mb-6 p-4 rounded-xl bg-green-100 dark:bg-green-900/20 text-green-700 dark:text-green-400 font-semibold flex items-center gap-2">
              <CheckCircle2 size={18} />
              Order placed successfully. We have emailed you the confirmation.
            </div>
          )}

          {notice && (
            <div className="mb-6 p-4 rounded-xl bg-green-100 dark:bg-green-900/20 text-green-700 dark:text-green-400">
              {notice}
            </div>
          )}

          {error && (
            <div className="mb-6 p-4 rounded-xl bg-red-100 dark:bg-red-900/20 text-red-600 dark:text-red-400">
              {error}
            </div>
          )}

          {loading ? (
            <div className="border border-gray-200 dark:border-gray-800 rounded-2xl p-6 text-gray-500">
              Loading order...
            </div>
          ) : !order ? (
            <div className="border border-gray-200 dark:border-gray-800 rounded-2xl p-6 text-gray-500">
              Order not found.
            </div>
          ) : (
            <div className="grid lg:grid-cols-3 gap-8">
              <div className="lg:col-span-2 space-y-6">
                {/* Header + timeline */}
                <div className="border border-gray-200 dark:border-gray-800 rounded-2xl p-6">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-sm text-gray-500">
                        Order #{order.invoiceNumber || order._id.slice(-8).toUpperCase()}
                      </p>
                      <p className="text-sm text-gray-500">
                        Placed on{" "}
                        {new Date(order.createdAt).toLocaleDateString("en-IN", {
                          day: "numeric",
                          month: "long",
                          year: "numeric",
                        })}
                      </p>
                    </div>
                    <span
                      className={`text-xs font-semibold px-3 py-1 rounded-full capitalize ${
                        statusStyles[order.orderStatus] || ""
                      }`}
                    >
                      {order.orderStatus}
                    </span>
                  </div>

                  {order.orderStatus === "cancelled" ? (
                    <div className="mt-6 p-4 rounded-xl bg-red-100 dark:bg-red-900/20 text-red-600 dark:text-red-400 text-sm">
                      This order was cancelled and the reserved stock was released.
                    </div>
                  ) : (
                    <div className="mt-8 grid grid-cols-4 gap-2">
                      {steps.map((step, index) => {
                        const reached = index <= currentStep;
                        const date = statusDate(step);

                        return (
                          <div key={step} className="text-center">
                            <div
                              className={`mx-auto w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold mb-2 ${
                                reached
                                  ? "bg-black text-white dark:bg-white dark:text-black"
                                  : "bg-gray-200 dark:bg-gray-800 text-gray-500"
                              }`}
                            >
                              {index + 1}
                            </div>
                            <p
                              className={`text-xs capitalize font-semibold ${
                                reached ? "" : "text-gray-400"
                              }`}
                            >
                              {step}
                            </p>
                            <p className="text-[10px] text-gray-500 mt-1">
                              {date
                                ? new Date(date).toLocaleDateString("en-IN", {
                                    day: "numeric",
                                    month: "short",
                                  })
                                : "—"}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {order.tracking?.number && (
                    <div className="mt-6 p-4 rounded-xl bg-gray-100 dark:bg-gray-900 text-sm">
                      <p className="font-semibold flex items-center gap-2 mb-1">
                        <Truck size={16} /> Shipment tracking
                      </p>
                      <p className="text-gray-600 dark:text-gray-400">
                        {order.tracking.courier || "Courier"} · AWB{" "}
                        <span className="font-mono">{order.tracking.number}</span>
                      </p>
                    </div>
                  )}
                </div>

                {/* Items */}
                <div className="border border-gray-200 dark:border-gray-800 rounded-2xl p-6">
                  <h2 className="text-lg font-bold mb-4">Items</h2>

                  <div className="space-y-4">
                    {order.products.map((item, index) => {
                      const name = item.name || item.product?.name || "Removed product";
                      const image = item.image || item.product?.images?.[0];

                      return (
                        <div key={index} className="flex items-center gap-4">
                          <div className="relative w-16 h-16 rounded-lg bg-gray-100 dark:bg-gray-900 overflow-hidden shrink-0">
                            <Image
                              src={image || "/images/shoe-1.jpg"}
                              alt={name}
                              fill
                              sizes="64px"
                              className="object-contain p-2"
                            />
                          </div>

                          <div className="flex-1 min-w-0">
                            {item.product?.slug ? (
                              <Link
                                href={`/products/${item.product.slug}`}
                                className="font-semibold hover:underline"
                              >
                                {name}
                              </Link>
                            ) : (
                              <p className="font-semibold">{name}</p>
                            )}
                            <p className="text-sm text-gray-500">
                              {[
                                item.size ? `Size ${item.size}` : "",
                                item.color,
                                `Qty ${item.quantity}`,
                              ]
                                .filter(Boolean)
                                .join(" · ")}{" "}
                              · {formatPrice(item.price)} each
                            </p>
                          </div>

                          <p className="font-semibold">
                            {formatPrice(item.price * item.quantity)}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Return / exchange */}
                {returnStatus !== "none" && (
                  <div className="border border-gray-200 dark:border-gray-800 rounded-2xl p-6">
                    <h2 className="text-lg font-bold mb-2">
                      {order.returnRequest?.type === "exchange"
                        ? "Exchange request"
                        : "Return request"}
                    </h2>
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      Status:{" "}
                      <span className="font-semibold capitalize">
                        {returnStatus}
                      </span>
                    </p>
                    <p className="text-sm text-gray-500 mt-1">
                      Reason: {order.returnRequest?.reason}
                    </p>
                    {order.returnRequest?.adminNote && (
                      <p className="text-sm text-gray-500 mt-1">
                        Note from our team: {order.returnRequest.adminNote}
                      </p>
                    )}
                  </div>
                )}

                {canRequestReturn && (
                  <div className="border border-gray-200 dark:border-gray-800 rounded-2xl p-6">
                    <h2 className="text-lg font-bold mb-2">
                      Return or exchange
                    </h2>
                    <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                      Wrong size? You can request one free size exchange within 7
                      days of delivery.
                    </p>

                    {!returnOpen ? (
                      <button
                        type="button"
                        onClick={() => setReturnOpen(true)}
                        className="px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-700 text-sm font-semibold hover:bg-gray-50 dark:hover:bg-gray-900"
                      >
                        Request return / exchange
                      </button>
                    ) : (
                      <form onSubmit={submitReturn} className="space-y-4">
                        <div>
                          <label className="block text-sm font-semibold mb-2">
                            What do you need?
                          </label>
                          <div className="flex gap-2">
                            {(["exchange", "return"] as const).map((type) => (
                              <button
                                key={type}
                                type="button"
                                onClick={() => setReturnType(type)}
                                className={`px-4 py-2 rounded-lg text-sm font-semibold border capitalize ${
                                  returnType === type
                                    ? "bg-black text-white dark:bg-white dark:text-black border-black dark:border-white"
                                    : "border-gray-300 dark:border-gray-700"
                                }`}
                              >
                                {type}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div>
                          <label className="block text-sm font-semibold mb-2">
                            Reason
                          </label>
                          <select
                            value={returnReason}
                            onChange={(event) => setReturnReason(event.target.value)}
                            className="w-full px-4 py-3 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-sm"
                          >
                            {RETURN_REASONS.map((reason) => (
                              <option key={reason} value={reason}>
                                {reason}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="block text-sm font-semibold mb-2">
                            Comment (optional)
                          </label>
                          <textarea
                            value={returnComment}
                            onChange={(event) => setReturnComment(event.target.value)}
                            rows={3}
                            className="w-full px-4 py-3 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-sm"
                            placeholder="Tell us the size you need, or any other detail"
                          />
                        </div>

                        <div className="flex gap-2">
                          <button
                            type="submit"
                            disabled={returnBusy}
                            className="px-4 py-2 rounded-lg bg-black text-white dark:bg-white dark:text-black text-sm font-semibold disabled:opacity-50"
                          >
                            {returnBusy ? "Sending..." : "Send request"}
                          </button>
                          <button
                            type="button"
                            onClick={() => setReturnOpen(false)}
                            className="px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-700 text-sm font-semibold"
                          >
                            Cancel
                          </button>
                        </div>
                      </form>
                    )}
                  </div>
                )}

                {/* Address */}
                <div className="border border-gray-200 dark:border-gray-800 rounded-2xl p-6">
                  <h2 className="text-lg font-bold mb-4">Delivery address</h2>
                  <p>{order.shippingAddress?.name}</p>
                  <p className="text-gray-500">{order.shippingAddress?.phone}</p>
                  <p className="text-gray-500">
                    {order.shippingAddress?.street}, {order.shippingAddress?.city}
                  </p>
                  <p className="text-gray-500">
                    {order.shippingAddress?.state} - {order.shippingAddress?.pincode}
                  </p>
                  <p className="text-gray-500">{order.shippingAddress?.country}</p>

                  {order.orderNotes && (
                    <p className="mt-4 text-sm text-gray-500">
                      Notes: {order.orderNotes}
                    </p>
                  )}
                </div>
              </div>

              {/* Summary */}
              <div className="h-fit border border-gray-200 dark:border-gray-800 rounded-2xl p-6 lg:sticky lg:top-24">
                <h2 className="text-lg font-bold mb-4">Payment summary</h2>

                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span>Subtotal</span>
                    <span>{formatPrice(order.subtotal)}</span>
                  </div>
                  {order.discount > 0 && (
                    <div className="flex justify-between text-green-600 dark:text-green-400">
                      <span>
                        Discount{order.couponCode ? ` (${order.couponCode})` : ""}
                      </span>
                      <span>-{formatPrice(order.discount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span>Shipping</span>
                    <span>
                      {order.shippingCost === 0
                        ? "FREE"
                        : formatPrice(order.shippingCost)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Tax</span>
                    <span>{formatPrice(order.tax)}</span>
                  </div>
                  <div className="flex justify-between font-bold text-base pt-3 border-t border-gray-100 dark:border-gray-800">
                    <span>Total</span>
                    <span>{formatPrice(order.totalAmount)}</span>
                  </div>
                </div>

                <p className="text-xs text-gray-500 mt-4">
                  Payment method:{" "}
                  {order.paymentMethod === "COD"
                    ? "Cash on delivery"
                    : order.paymentMethod}
                </p>

                <button
                  onClick={downloadInvoice}
                  disabled={downloading}
                  className="mt-6 w-full flex items-center justify-center gap-2 px-4 py-3 rounded-lg border border-gray-300 dark:border-gray-700 font-semibold hover:bg-gray-50 dark:hover:bg-gray-900 disabled:opacity-50"
                >
                  <Download size={16} />
                  {downloading ? "Preparing PDF..." : "Download invoice"}
                </button>

                {(order.orderStatus === "pending" ||
                  order.orderStatus === "confirmed") && (
                  <button
                    onClick={cancelOrder}
                    disabled={cancelling}
                    className="mt-3 w-full px-4 py-3 rounded-lg border border-red-500 text-red-600 font-semibold hover:bg-red-50 dark:hover:bg-red-900/20 disabled:opacity-50"
                  >
                    {cancelling ? "Cancelling..." : "Cancel order"}
                  </button>
                )}

                <Link
                  href="/products"
                  className="block text-center mt-4 text-sm text-gray-600 dark:text-gray-400 hover:underline"
                >
                  Continue shopping
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>

      <Footer />
    </main>
  );
}
