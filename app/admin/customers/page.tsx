"use client";

import { useEffect, useState } from "react";
import axios from "axios";
import { useAuthStore } from "@/store/useAuthStore";
import { formatPrice } from "@/lib/utils/validators";

interface Customer {
  _id: string;
  name: string;
  email: string;
  createdAt: string;
  wishlistCount: number;
  orders: number;
  spent: number;
  lastOrderAt: string | null;
}

export default function AdminCustomersPage() {
  const { token } = useAuthStore();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  useEffect(() => {
    let cancelled = false;

    const fetchCustomers = async () => {
      setLoading(true);
      setError("");

      try {
        const response = await axios.get("/api/admin/customers", {
          headers: { Authorization: `Bearer ${token}` },
          params: search ? { search } : {},
        });

        if (!cancelled) setCustomers(response.data.data || []);
      } catch (err: any) {
        if (!cancelled) {
          setError(err.response?.data?.message || "Could not load customers.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    const timer = setTimeout(fetchCustomers, search ? 350 : 0);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [token, search]);

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-4xl font-black">Customers</h1>
          <p className="text-gray-500 text-sm mt-1">
            {customers.length} registered customer
            {customers.length === 1 ? "" : "s"}
          </p>
        </div>

        <input
          type="text"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search name or email..."
          className="w-full sm:w-72 px-4 py-3 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900"
        />
      </div>

      {error && (
        <div className="mb-6 p-4 rounded-xl bg-red-100 dark:bg-red-900/20 text-red-600 dark:text-red-400">
          {error}
        </div>
      )}

      {loading ? (
        <div className="border border-gray-200 dark:border-gray-800 rounded-2xl p-6 text-gray-500">
          Loading customers...
        </div>
      ) : customers.length === 0 ? (
        <div className="border border-gray-200 dark:border-gray-800 rounded-2xl p-6 text-gray-500">
          No customers found.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-gray-200 dark:border-gray-800">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 dark:bg-gray-900 text-left">
              <tr>
                <th className="p-4 font-semibold">Customer</th>
                <th className="p-4 font-semibold">Joined</th>
                <th className="p-4 font-semibold">Orders</th>
                <th className="p-4 font-semibold">Spent</th>
                <th className="p-4 font-semibold">Wishlist</th>
                <th className="p-4 font-semibold">Last order</th>
              </tr>
            </thead>
            <tbody>
              {customers.map((customer) => (
                <tr
                  key={customer._id}
                  className="border-t border-gray-100 dark:border-gray-800"
                >
                  <td className="p-4">
                    <p className="font-semibold">{customer.name}</p>
                    <p className="text-gray-500 text-xs">{customer.email}</p>
                  </td>
                  <td className="p-4 text-gray-500">
                    {new Date(customer.createdAt).toLocaleDateString("en-IN", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })}
                  </td>
                  <td className="p-4 font-semibold">{customer.orders}</td>
                  <td className="p-4">{formatPrice(customer.spent)}</td>
                  <td className="p-4">{customer.wishlistCount}</td>
                  <td className="p-4 text-gray-500">
                    {customer.lastOrderAt
                      ? new Date(customer.lastOrderAt).toLocaleDateString(
                          "en-IN",
                          { day: "numeric", month: "short", year: "numeric" }
                        )
                      : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
