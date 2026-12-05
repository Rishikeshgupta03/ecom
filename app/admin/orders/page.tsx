"use client";

import { useCallback, useEffect, useState } from "react";
import axios from "axios";
import { ChevronDown, ChevronUp, Download, Truck } from "lucide-react";
import { useAuthStore } from "@/store/useAuthStore";
import { formatPrice } from "@/lib/utils/validators";

interface AdminOrderItem {
  product?: { name?: string; slug?: string } | null;
  name?: string;
  size?: string;
  color?: string;
  quantity: number;
  price: number;
}

interface AdminOrder {
  _id: string;
  invoiceNumber?: string;
  totalAmount: number;
  subtotal: number;
  discount: number;
  couponCode: string;
  shippingCost: number;
  tax: number;
  orderStatus: string;
  paymentMethod: string;
  orderNotes: string;
  createdAt: string;
  tracking?: { courier?: string; number?: string };
  returnRequest?: {
    status: "none" | "requested" | "approved" | "rejected" | "completed";
    type: "return" | "exchange" | "";
    reason: string;
    comment: string;
    adminNote: string;
  };
  user?: { name?: string; email?: string } | null;
  shippingAddress?: {
    name?: string;
    phone?: string;
    street?: string;
    city?: string;
    state?: string;
    pincode?: string;
    country?: string;
  };
  products: AdminOrderItem[];
}

const statuses = [
  "pending",
  "confirmed",
  "shipped",
  "delivered",
  "cancelled",
];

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

const COURIERS = [
  "Delhivery",
  "Blue Dart",
  "DTDC",
  "Ekart",
  "XpressBees",
  "India Post",
  "Other",
];

export default function AdminOrdersPage() {
  const { token } = useAuthStore();
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [filter, setFilter] = useState("all");
  const [expanded, setExpanded] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [trackingDraft, setTrackingDraft] = useState<
    Record<string, { courier: string; number: string }>
  >({});
  const [adminNote, setAdminNote] = useState<Record<string, string>>({});

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await axios.get("/api/admin/orders?limit=100", {
        headers: { Authorization: `Bearer ${token}` },
      });
      setOrders(response.data.data || []);
    } catch (err: any) {
      setError(err.response?.data?.message || "Could not load orders.");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  const updateOrder = async (
    order: AdminOrder,
    payload: Record<string, unknown>,
    message: string
  ) => {
    setUpdatingId(order._id);
    setError("");
    setNotice("");

    try {
      await axios.patch(`/api/admin/orders/${order._id}`, payload, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setNotice(message);
      await fetchOrders();
    } catch (err: any) {
      setError(err.response?.data?.message || "Could not update this order.");
    } finally {
      setUpdatingId(null);
    }
  };

  const changeStatus = (order: AdminOrder, orderStatus: string) =>
    updateOrder(
      order,
      { orderStatus },
      `Order #${order._id.slice(-8).toUpperCase()} marked as ${orderStatus}.`
    );

  const saveTracking = (order: AdminOrder) => {
    const draft = trackingDraft[order._id] || {
      courier: order.tracking?.courier || "",
      number: order.tracking?.number || "",
    };

    return updateOrder(order, { tracking: draft }, "Tracking details saved.");
  };

  const decideReturn = (
    order: AdminOrder,
    status: "approved" | "rejected" | "completed"
  ) =>
    updateOrder(
      order,
      {
        returnDecision: {
          status,
          adminNote: adminNote[order._id] || "",
        },
      },
      `Return request ${status}. Customer has been emailed.`
    );

  const downloadInvoice = async (order: AdminOrder) => {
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
        { name: order.shippingAddress?.name, email: order.user?.email }
      );
    } catch (err) {
      console.error("Invoice generation failed:", err);
      setError("Could not generate the invoice.");
    }
  };

  const visibleOrders =
    filter === "all"
      ? orders
      : filter === "returns"
      ? orders.filter(
          (order) =>
            order.returnRequest?.status === "requested" ||
            order.returnRequest?.status === "approved"
        )
      : orders.filter((order) => order.orderStatus === filter);

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-4xl font-black">Orders</h1>
        <p className="text-gray-500 text-sm mt-1">
          Confirm, pack, add tracking numbers and handle returns and exchanges.
        </p>
      </div>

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

      <div className="flex flex-wrap gap-2 mb-6">
        {["all", "returns", ...statuses].map((status) => (
          <button
            key={status}
            onClick={() => setFilter(status)}
            className={`px-4 py-2 rounded-lg text-sm font-medium capitalize transition ${
              filter === status
                ? "bg-black text-white dark:bg-white dark:text-black"
                : "border border-gray-300 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-900"
            }`}
          >
            {status === "returns" ? "Return requests" : status}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="border border-gray-200 dark:border-gray-800 rounded-2xl p-6 text-gray-500">
          Loading orders...
        </div>
      ) : visibleOrders.length === 0 ? (
        <div className="border border-gray-200 dark:border-gray-800 rounded-2xl p-6 text-gray-500">
          No orders in this view.
        </div>
      ) : (
        <div className="space-y-4">
          {visibleOrders.map((order) => {
            const itemCount = order.products.reduce(
              (sum, item) => sum + item.quantity,
              0
            );
            const isOpen = expanded === order._id;
            const draft = trackingDraft[order._id] || {
              courier: order.tracking?.courier || "",
              number: order.tracking?.number || "",
            };
            const returnStatus = order.returnRequest?.status || "none";

            return (
              <div
                key={order._id}
                className="border border-gray-200 dark:border-gray-800 rounded-2xl"
              >
                <div className="p-5 flex flex-col lg:flex-row lg:items-center gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-3 flex-wrap">
                      <p className="font-bold">
                        #{order.invoiceNumber || order._id.slice(-8).toUpperCase()}
                      </p>
                      <span
                        className={`text-xs font-semibold px-3 py-1 rounded-full capitalize ${
                          statusStyles[order.orderStatus] || ""
                        }`}
                      >
                        {order.orderStatus}
                      </span>
                      {returnStatus === "requested" && (
                        <span className="text-xs font-semibold px-3 py-1 rounded-full bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400">
                          Return requested
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-gray-500 mt-1">
                      {order.user?.name || order.shippingAddress?.name || "Guest"} ·{" "}
                      {order.user?.email || order.shippingAddress?.phone || "No contact"}{" "}
                      · {itemCount} {itemCount === 1 ? "item" : "items"} ·{" "}
                      {new Date(order.createdAt).toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </p>
                  </div>

                  <div className="flex items-center gap-3 flex-wrap">
                    <span className="font-bold">
                      {formatPrice(order.totalAmount)}
                    </span>

                    <select
                      value={order.orderStatus}
                      onChange={(event) => changeStatus(order, event.target.value)}
                      disabled={updatingId === order._id}
                      className="px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-sm capitalize disabled:opacity-50"
                      aria-label="Order status"
                    >
                      {statuses.map((status) => (
                        <option key={status} value={status}>
                          {status}
                        </option>
                      ))}
                    </select>

                    <button
                      onClick={() => downloadInvoice(order)}
                      className="p-2 rounded-lg border border-gray-300 dark:border-gray-700"
                      aria-label="Download invoice"
                      title="Download invoice"
                    >
                      <Download size={16} />
                    </button>

                    <button
                      onClick={() => setExpanded(isOpen ? null : order._id)}
                      className="p-2 rounded-lg border border-gray-300 dark:border-gray-700"
                      aria-label="Toggle order details"
                    >
                      {isOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                    </button>
                  </div>
                </div>

                {isOpen && (
                  <div className="border-t border-gray-100 dark:border-gray-800 p-5 grid md:grid-cols-2 gap-6 text-sm">
                    <div>
                      <h3 className="font-semibold mb-3">Items to pack</h3>
                      <ul className="space-y-3">
                        {order.products.map((item, index) => (
                          <li key={index} className="flex justify-between gap-4">
                            <span>
                              {item.name || item.product?.name || "Removed product"}
                              <span className="block text-xs text-gray-500">
                                {[
                                  item.size ? `Size ${item.size}` : "No size",
                                  item.color,
                                  `Qty ${item.quantity}`,
                                ]
                                  .filter(Boolean)
                                  .join(" · ")}
                              </span>
                            </span>
                            <span className="font-semibold shrink-0">
                              {formatPrice(item.price * item.quantity)}
                            </span>
                          </li>
                        ))}
                      </ul>

                      <div className="mt-4 pt-4 border-t border-gray-100 dark:border-gray-800 space-y-1">
                        <div className="flex justify-between">
                          <span>Subtotal</span>
                          <span>{formatPrice(order.subtotal)}</span>
                        </div>
                        {order.discount > 0 && (
                          <div className="flex justify-between text-green-600">
                            <span>
                              Discount
                              {order.couponCode ? ` (${order.couponCode})` : ""}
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
                        <div className="flex justify-between font-bold pt-1">
                          <span>Total ({order.paymentMethod})</span>
                          <span>{formatPrice(order.totalAmount)}</span>
                        </div>
                      </div>

                      {order.orderNotes && (
                        <p className="mt-3 text-gray-500">
                          Customer notes: {order.orderNotes}
                        </p>
                      )}
                    </div>

                    <div className="space-y-5">
                      <div>
                        <h3 className="font-semibold mb-2">Shipping address</h3>
                        <p>{order.shippingAddress?.name}</p>
                        <p className="text-gray-500">{order.shippingAddress?.phone}</p>
                        <p className="text-gray-500">
                          {order.shippingAddress?.street},{" "}
                          {order.shippingAddress?.city}
                        </p>
                        <p className="text-gray-500">
                          {order.shippingAddress?.state} -{" "}
                          {order.shippingAddress?.pincode}
                        </p>
                        <p className="text-gray-500">
                          {order.shippingAddress?.country}
                        </p>
                      </div>

                      <div className="p-4 rounded-xl bg-gray-50 dark:bg-gray-900">
                        <h3 className="font-semibold mb-2 flex items-center gap-2">
                          <Truck size={16} /> Courier &amp; tracking
                        </h3>
                        <div className="grid grid-cols-2 gap-2">
                          <select
                            value={draft.courier}
                            onChange={(event) =>
                              setTrackingDraft((drafts) => ({
                                ...drafts,
                                [order._id]: {
                                  ...draft,
                                  courier: event.target.value,
                                },
                              }))
                            }
                            className="px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-black text-sm"
                          >
                            <option value="">Select courier</option>
                            {COURIERS.map((courier) => (
                              <option key={courier} value={courier}>
                                {courier}
                              </option>
                            ))}
                          </select>
                          <input
                            value={draft.number}
                            onChange={(event) =>
                              setTrackingDraft((drafts) => ({
                                ...drafts,
                                [order._id]: {
                                  ...draft,
                                  number: event.target.value,
                                },
                              }))
                            }
                            placeholder="AWB number"
                            className="px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-black text-sm"
                          />
                        </div>
                        <button
                          onClick={() => saveTracking(order)}
                          disabled={updatingId === order._id}
                          className="mt-2 px-3 py-2 rounded-lg bg-black text-white dark:bg-white dark:text-black text-xs font-semibold disabled:opacity-50"
                        >
                          Save tracking
                        </button>
                      </div>

                      {returnStatus !== "none" && (
                        <div className="p-4 rounded-xl border border-orange-200 dark:border-orange-800 bg-orange-50 dark:bg-orange-900/10">
                          <h3 className="font-semibold mb-1 capitalize">
                            {order.returnRequest?.type || "return"} request ·{" "}
                            {returnStatus}
                          </h3>
                          <p className="text-xs text-gray-600 dark:text-gray-400">
                            {order.returnRequest?.reason}
                          </p>
                          {order.returnRequest?.comment && (
                            <p className="text-xs text-gray-500 mt-1">
                              Customer: {order.returnRequest.comment}
                            </p>
                          )}

                          {returnStatus === "requested" && (
                            <>
                              <input
                                value={adminNote[order._id] || ""}
                                onChange={(event) =>
                                  setAdminNote((notes) => ({
                                    ...notes,
                                    [order._id]: event.target.value,
                                  }))
                                }
                                placeholder="Note to customer (optional)"
                                className="w-full mt-2 px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-black text-xs"
                              />
                              <div className="flex flex-wrap gap-2 mt-2">
                                <button
                                  onClick={() => decideReturn(order, "approved")}
                                  disabled={updatingId === order._id}
                                  className="px-3 py-2 rounded-lg bg-green-600 text-white text-xs font-semibold disabled:opacity-50"
                                >
                                  Approve
                                </button>
                                <button
                                  onClick={() => decideReturn(order, "rejected")}
                                  disabled={updatingId === order._id}
                                  className="px-3 py-2 rounded-lg bg-red-600 text-white text-xs font-semibold disabled:opacity-50"
                                >
                                  Reject
                                </button>
                              </div>
                            </>
                          )}

                          {returnStatus === "approved" && (
                            <button
                              onClick={() => decideReturn(order, "completed")}
                              disabled={updatingId === order._id}
                              className="mt-2 px-3 py-2 rounded-lg bg-black text-white dark:bg-white dark:text-black text-xs font-semibold disabled:opacity-50"
                            >
                              Mark as completed
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
