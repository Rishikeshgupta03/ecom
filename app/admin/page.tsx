"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import axios from "axios";
import { useAuthStore } from "@/store/useAuthStore";
import { formatPrice } from "@/lib/utils/validators";

interface AdminOrder {
  _id: string;
  totalAmount: number;
  orderStatus: string;
  createdAt: string;
  user?: { name?: string; email?: string } | null;
  products: Array<{
    product?: { name?: string } | null;
    quantity: number;
  }>;
}

interface Analytics {
  totalProducts: number;
  totalOrders: number;
  totalCustomers: number;
  totalRevenue: number;
  recentOrders: AdminOrder[];
}

const managementLinks = [
  { label: "Manage Products", href: "/admin/products" },
  { label: "Manage Orders", href: "/admin/orders" },
  { label: "Customers", href: "/admin/customers" },
  { label: "Analytics", href: "/admin/analytics" },
];

const statusStyles: Record<string, string> = {
  pending: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400",
  confirmed: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400",
  shipped: "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400",
  delivered: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400",
  cancelled: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400",
};

export default function AdminPage() {
  const { token } = useAuthStore();

  const [analytics, setAnalytics] = useState<Analytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    const fetchAnalytics = async () => {
      setLoading(true);
      setError("");

      try {
        const response = await axios.get("/api/admin/analytics", {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (!cancelled) {
          setAnalytics(response.data.data);
        }
      } catch (err: any) {
        if (!cancelled) {
          setError(
            err.response?.data?.message || "Could not load analytics right now."
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchAnalytics();

    return () => {
      cancelled = true;
    };
  }, [token]);

  const stats = [
    { label: "Products", value: analytics ? analytics.totalProducts : "—" },
    { label: "Orders", value: analytics ? analytics.totalOrders : "—" },
    { label: "Customers", value: analytics ? analytics.totalCustomers : "—" },
    {
      label: "Revenue",
      value: analytics ? formatPrice(analytics.totalRevenue) : "—",
    },
  ];

  return (
    <div>
      <h1 className="text-4xl font-black mb-8">Admin Dashboard</h1>

      {error && (
        <div className="p-4 rounded-2xl bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400 mb-8">
          {error}
        </div>
      )}

      <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-6 mb-12">
        {stats.map((stat) => (
          <div
            key={stat.label}
            className="bg-gray-100 dark:bg-gray-900 p-6 rounded-2xl"
          >
            <h3 className="text-gray-500 mb-2 text-sm">{stat.label}</h3>
            <h2 className="text-3xl font-bold">
              {loading ? "..." : stat.value}
            </h2>
          </div>
        ))}
      </div>

      <h2 className="text-2xl font-bold mb-6">Recent Orders</h2>

      <div className="border border-gray-200 dark:border-gray-800 rounded-2xl p-6 mb-12">
        {loading ? (
          <p className="text-gray-500">Loading orders...</p>
        ) : !analytics || analytics.recentOrders.length === 0 ? (
          <p className="text-gray-500">No orders placed yet.</p>
        ) : (
          <div className="space-y-4">
            {analytics.recentOrders.map((order) => {
              const itemCount = order.products.reduce(
                (sum, item) => sum + item.quantity,
                0
              );

              return (
                <Link
                  key={order._id}
                  href="/admin/orders"
                  className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-gray-100 dark:border-gray-800 last:border-0 last:pb-0 hover:opacity-80 transition"
                >
                  <div>
                    <p className="font-semibold">
                      #{order._id.slice(-8).toUpperCase()} ·{" "}
                      {order.user?.name || "Guest"}
                    </p>
                    <p className="text-sm text-gray-500">
                      {order.user?.email || "No email"} · {itemCount}{" "}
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

      <h2 className="text-2xl font-bold mb-6">Management</h2>

      <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-6">
        {managementLinks.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            className="p-6 rounded-2xl border border-gray-200 dark:border-gray-800 hover:bg-gray-100 dark:hover:bg-gray-900 transition"
          >
            {link.label}
          </Link>
        ))}
      </div>
    </div>
  );
}
