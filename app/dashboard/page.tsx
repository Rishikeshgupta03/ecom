"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import axios from "axios";
import { Navbar } from "@/components/common/Navbar";
import { Footer } from "@/components/common/Footer";
import { useAuthStore } from "@/store/useAuthStore";
import { formatPrice } from "@/lib/utils/validators";

interface DashboardOrder {
  _id: string;
  totalAmount: number;
  orderStatus: string;
  createdAt: string;
  products: Array<{
    product?: { name?: string } | null;
    quantity: number;
    price: number;
  }>;
}

const statusStyles: Record<string, string> = {
  pending: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400",
  confirmed: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400",
  shipped: "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400",
  delivered: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400",
  cancelled: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400",
};

function DashboardContent() {
  const { user, token } = useAuthStore();
  const searchParams = useSearchParams();
  const orderCreated = searchParams.get("orderCreated") === "true";

  const [mounted, setMounted] = useState(false);
  const [orders, setOrders] = useState<DashboardOrder[]>([]);
  const [wishlistCount, setWishlistCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [resending, setResending] = useState(false);
  const [verifyNotice, setVerifyNotice] = useState("");
  const [devVerifyLink, setDevVerifyLink] = useState("");

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted) return;

    if (!token) {
      setOrders([]);
      setLoading(false);
      return;
    }

    let cancelled = false;

    const fetchOrders = async () => {
      setLoading(true);
      setError("");

      try {
        const [ordersResponse, wishlistResponse] = await Promise.all([
          axios.get("/api/orders", {
            headers: { Authorization: `Bearer ${token}` },
          }),
          axios.get("/api/wishlist", {
            headers: { Authorization: `Bearer ${token}` },
          }),
        ]);

        if (!cancelled) {
          setOrders(ordersResponse.data.data || []);
          setWishlistCount(wishlistResponse.data.data?.length || 0);
        }
      } catch (err: any) {
        if (!cancelled) {
          setError(
            err.response?.data?.message || "Could not load your orders right now."
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchOrders();

    return () => {
      cancelled = true;
    };
  }, [mounted, token]);

  const resendVerification = async () => {
    if (!token) return;

    setResending(true);
    setVerifyNotice("");
    setDevVerifyLink("");

    try {
      const response = await axios.post(
        "/api/auth/resend-verification",
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setVerifyNotice(response.data.message || "Verification email sent.");
      if (response.data.devLink) setDevVerifyLink(response.data.devLink);
    } catch (err: any) {
      setVerifyNotice(
        err.response?.data?.message ||
          "Could not send the verification email."
      );
    } finally {
      setResending(false);
    }
  };

  if (!mounted) {
    return <p className="text-gray-500">Loading your dashboard...</p>;
  }

  if (!user || !token) {
    return (
      <div className="text-center py-16">
        <p className="text-lg mb-6">Please log in to view your dashboard</p>
        <Link href="/login" className="btn-primary">
          Go to Login
        </Link>
      </div>
    );
  }

  const pendingOrders = orders.filter(
    (order) => order.orderStatus === "pending" || order.orderStatus === "confirmed"
  ).length;

  const stats = [
    { label: "Orders", value: orders.length },
    { label: "In Progress", value: pendingOrders },
    { label: "Wishlist", value: wishlistCount },
    { label: "Addresses", value: user.addresses?.length || 0 },
  ];

  return (
    <>
      {orderCreated && (
        <div className="mb-8 p-4 rounded-2xl bg-green-100 dark:bg-green-900/20 text-green-700 dark:text-green-400 font-semibold">
          ✓ Your order has been placed. You can pay in cash on delivery.
        </div>
      )}

      {user.emailVerified === false && (
        <div className="mb-8 p-6 rounded-2xl border border-yellow-300 dark:border-yellow-700 bg-yellow-50 dark:bg-yellow-900/20">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <p className="font-semibold">Verify your email address</p>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Confirm {user.email} so we can send order updates and password
                reset links.
              </p>
            </div>
            <button
              onClick={resendVerification}
              disabled={resending}
              className="px-4 py-2 rounded-lg bg-black text-white dark:bg-white dark:text-black text-sm font-semibold disabled:opacity-50 shrink-0"
            >
              {resending ? "Sending..." : "Resend verification email"}
            </button>
          </div>

          {verifyNotice && (
            <p className="mt-3 text-sm text-gray-700 dark:text-gray-300">
              {verifyNotice}
              {devVerifyLink && (
                <>
                  {" "}
                  <a href={devVerifyLink} className="underline font-semibold">
                    Open verification link
                  </a>
                </>
              )}
            </p>
          )}
        </div>
      )}

      {/* Profile Card */}
      <div className="bg-gray-100 dark:bg-gray-900 rounded-2xl p-8 mb-8">
        <h2 className="text-2xl font-bold mb-2">{user.name}</h2>
        <p className="text-gray-500">{user.email}</p>
        <p className="text-xs text-gray-400 mt-2 capitalize">
          {user.role} account
        </p>
      </div>

      {/* Stats */}
      <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat) => (
          <div
            key={stat.label}
            className="p-8 rounded-2xl border border-gray-200 dark:border-gray-800"
          >
            <h3 className="text-gray-500 mb-2">{stat.label}</h3>
            <h2 className="text-4xl font-bold">{stat.value}</h2>
          </div>
        ))}
      </div>

      {/* Recent Orders */}
      <div className="mt-12">
        <h2 className="text-3xl font-bold mb-6">Recent Orders</h2>

        {error && (
          <div className="p-4 rounded-2xl bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400 mb-6">
            {error}
          </div>
        )}

        {loading ? (
          <div className="border border-gray-200 dark:border-gray-800 rounded-2xl p-6 text-gray-500">
            Loading orders...
          </div>
        ) : orders.length === 0 ? (
          <div className="border border-gray-200 dark:border-gray-800 rounded-2xl p-6">
            <p className="text-gray-600 dark:text-gray-400 mb-4">
              You haven&apos;t placed any orders yet.
            </p>
            <Link href="/products" className="btn-primary inline-block">
              Start Shopping
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {orders.slice(0, 5).map((order) => {
              const itemCount = order.products.reduce(
                (sum, item) => sum + item.quantity,
                0
              );
              const firstProduct = order.products[0]?.product?.name;

              return (
                <Link
                  key={order._id}
                  href={`/dashboard/orders/${order._id}`}
                  className="border border-gray-200 dark:border-gray-800 rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 hover:bg-gray-50 dark:hover:bg-gray-900 transition"
                >
                  <div>
                    <p className="font-semibold">
                      {firstProduct || "Order items"}
                      {order.products.length > 1
                        ? ` + ${order.products.length - 1} more`
                        : ""}
                    </p>
                    <p className="text-gray-500 text-sm">
                      #{order._id.slice(-8).toUpperCase()} · {itemCount}{" "}
                      {itemCount === 1 ? "item" : "items"} ·{" "}
                      {new Date(order.createdAt).toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </p>
                  </div>

                  <div className="flex items-center gap-4">
                    <span className="font-bold">
                      {formatPrice(order.totalAmount)}
                    </span>
                    <span
                      className={`text-xs font-semibold px-3 py-1 rounded-full capitalize ${
                        statusStyles[order.orderStatus] || ""
                      }`}
                    >
                      {order.orderStatus}
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
}

export default function DashboardPage() {
  return (
    <main className="min-h-screen bg-white dark:bg-black">
      <Navbar />

      <div className="pt-28 pb-20">
        <div className="container-custom">
          <h1 className="text-5xl font-black mb-10">My Dashboard</h1>

          <Suspense fallback={<p className="text-gray-500">Loading...</p>}>
            <DashboardContent />
          </Suspense>
        </div>
      </div>

      <Footer />
    </main>
  );
}
