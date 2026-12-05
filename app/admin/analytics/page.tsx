"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import axios from "axios";
import { useAuthStore } from "@/store/useAuthStore";
import { formatPrice } from "@/lib/utils/validators";

interface MonthlyRevenue {
  _id: { year: number; month: number };
  revenue: number;
  orders: number;
}

interface StatusCount {
  _id: string;
  count: number;
}

interface TopProduct {
  productId: string;
  name: string;
  quantity: number;
  revenue: number;
}

interface LowStockProduct {
  _id: string;
  name: string;
  stock: number;
  price: number;
}

interface Analytics {
  totalProducts: number;
  totalOrders: number;
  totalCustomers: number;
  totalRevenue: number;
  statusBreakdown: StatusCount[];
  monthlyRevenue: MonthlyRevenue[];
  topProducts: TopProduct[];
  lowStock: LowStockProduct[];
}

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

const statusColors: Record<string, string> = {
  pending: "bg-yellow-500",
  confirmed: "bg-blue-500",
  shipped: "bg-purple-500",
  delivered: "bg-green-500",
  cancelled: "bg-red-500",
};

export default function AnalyticsPage() {
  const { token } = useAuthStore();
  const [data, setData] = useState<Analytics | null>(null);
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

        if (!cancelled) setData(response.data.data);
      } catch (err: any) {
        if (!cancelled) {
          setError(err.response?.data?.message || "Could not load analytics.");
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

  const maxRevenue = Math.max(
    1,
    ...(data?.monthlyRevenue.map((month) => month.revenue) || [1])
  );

  const totalStatusCount =
    data?.statusBreakdown.reduce((sum, status) => sum + status.count, 0) || 0;

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-4xl font-black">Analytics</h1>
        <p className="text-gray-500 text-sm mt-1">
          Sales, customers and stock at a glance.
        </p>
      </div>

      {error && (
        <div className="mb-6 p-4 rounded-xl bg-red-100 dark:bg-red-900/20 text-red-600 dark:text-red-400">
          {error}
        </div>
      )}

      {loading ? (
        <div className="border border-gray-200 dark:border-gray-800 rounded-2xl p-6 text-gray-500">
          Loading analytics...
        </div>
      ) : !data ? (
        <div className="border border-gray-200 dark:border-gray-800 rounded-2xl p-6 text-gray-500">
          No analytics data available.
        </div>
      ) : (
        <div className="space-y-8">
          <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-6">
            {[
              { label: "Revenue", value: formatPrice(data.totalRevenue) },
              { label: "Orders", value: data.totalOrders },
              { label: "Customers", value: data.totalCustomers },
              { label: "Products", value: data.totalProducts },
            ].map((stat) => (
              <div
                key={stat.label}
                className="bg-gray-100 dark:bg-gray-900 p-6 rounded-2xl"
              >
                <h3 className="text-gray-500 mb-2 text-sm">{stat.label}</h3>
                <h2 className="text-3xl font-bold">{stat.value}</h2>
              </div>
            ))}
          </div>

          <div className="grid lg:grid-cols-2 gap-6">
            <div className="rounded-2xl border border-gray-200 dark:border-gray-800 p-6">
              <h2 className="text-xl font-bold mb-6">Revenue · last 6 months</h2>

              {data.monthlyRevenue.length === 0 ? (
                <p className="text-gray-500 text-sm">
                  No orders in the last six months.
                </p>
              ) : (
                <div className="space-y-4">
                  {data.monthlyRevenue.map((month) => (
                    <div key={`${month._id.year}-${month._id.month}`}>
                      <div className="flex justify-between text-sm mb-1">
                        <span className="font-medium">
                          {MONTHS[month._id.month - 1]} {month._id.year}
                        </span>
                        <span className="text-gray-500">
                          {formatPrice(month.revenue)} · {month.orders} orders
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-gray-200 dark:bg-gray-800 overflow-hidden">
                        <div
                          className="h-full bg-black dark:bg-white"
                          style={{
                            width: `${Math.max(
                              4,
                              (month.revenue / maxRevenue) * 100
                            )}%`,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-gray-200 dark:border-gray-800 p-6">
              <h2 className="text-xl font-bold mb-6">Orders by status</h2>

              {totalStatusCount === 0 ? (
                <p className="text-gray-500 text-sm">No orders yet.</p>
              ) : (
                <div className="space-y-4">
                  {data.statusBreakdown.map((status) => (
                    <div key={status._id}>
                      <div className="flex justify-between text-sm mb-1">
                        <span className="capitalize font-medium">
                          {status._id}
                        </span>
                        <span className="text-gray-500">
                          {status.count} ({Math.round(
                            (status.count / totalStatusCount) * 100
                          )}
                          %)
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-gray-200 dark:bg-gray-800 overflow-hidden">
                        <div
                          className={`h-full ${
                            statusColors[status._id] || "bg-gray-500"
                          }`}
                          style={{
                            width: `${(status.count / totalStatusCount) * 100}%`,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="grid lg:grid-cols-2 gap-6">
            <div className="rounded-2xl border border-gray-200 dark:border-gray-800 p-6">
              <h2 className="text-xl font-bold mb-6">Top products</h2>

              {data.topProducts.length === 0 ? (
                <p className="text-gray-500 text-sm">
                  No sales recorded yet.
                </p>
              ) : (
                <ul className="space-y-4">
                  {data.topProducts.map((product, index) => (
                    <li key={product.productId} className="flex justify-between gap-4">
                      <span className="flex items-center gap-3">
                        <span className="w-6 h-6 rounded-full bg-gray-200 dark:bg-gray-800 flex items-center justify-center text-xs font-bold">
                          {index + 1}
                        </span>
                        {product.name}
                      </span>
                      <span className="text-right">
                        <span className="block font-semibold">
                          {product.quantity} sold
                        </span>
                        <span className="text-xs text-gray-500">
                          {formatPrice(product.revenue)}
                        </span>
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="rounded-2xl border border-gray-200 dark:border-gray-800 p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-bold">Low stock</h2>
                <Link
                  href="/admin/products"
                  className="text-sm font-semibold hover:underline"
                >
                  Manage
                </Link>
              </div>

              {data.lowStock.length === 0 ? (
                <p className="text-gray-500 text-sm">
                  Every product has healthy stock.
                </p>
              ) : (
                <ul className="space-y-3">
                  {data.lowStock.map((product) => (
                    <li
                      key={product._id}
                      className="flex justify-between text-sm"
                    >
                      <span>{product.name}</span>
                      <span
                        className={
                          product.stock === 0
                            ? "text-red-600 font-semibold"
                            : "text-yellow-600 font-semibold"
                        }
                      >
                        {product.stock} left
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
