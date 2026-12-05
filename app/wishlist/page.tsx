"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import axios from "axios";
import { Heart } from "lucide-react";
import { Navbar } from "@/components/common/Navbar";
import { Footer } from "@/components/common/Footer";
import { useAuthStore } from "@/store/useAuthStore";
import { useCartStore } from "@/store/useCartStore";
import { Product } from "@/types";
import { formatPrice } from "@/lib/utils/validators";

export default function WishlistPage() {
  const { user, token } = useAuthStore();
  const { addToCart } = useCartStore();

  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (!token) {
      setLoading(false);
      return;
    }

    let cancelled = false;

    const fetchWishlist = async () => {
      setLoading(true);
      setError("");

      try {
        const response = await axios.get("/api/wishlist", {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (!cancelled) setProducts(response.data.data || []);
      } catch (err: any) {
        if (!cancelled) {
          setError(err.response?.data?.message || "Could not load your wishlist.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchWishlist();

    return () => {
      cancelled = true;
    };
  }, [token]);

  const remove = async (productId: string) => {
    setNotice("");

    try {
      await axios.delete(`/api/wishlist?productId=${productId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setProducts((items) => items.filter((item) => item._id !== productId));
      setNotice("Removed from wishlist.");
    } catch (err: any) {
      setError(err.response?.data?.message || "Could not update your wishlist.");
    }
  };

  return (
    <main className="min-h-screen bg-white dark:bg-black">
      <Navbar />

      <div className="pt-24 pb-20">
        <div className="container-custom">
          <h1 className="text-heading-lg mb-10">My Wishlist</h1>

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

          {!user || !token ? (
            <div className="text-center py-16">
              <Heart size={48} className="mx-auto mb-4 opacity-40" />
              <p className="mb-6 text-gray-600 dark:text-gray-400">
                Log in to see the products you saved.
              </p>
              <Link href="/login" className="btn-primary">
                Go to Login
              </Link>
            </div>
          ) : loading ? (
            <div className="border border-gray-200 dark:border-gray-800 rounded-2xl p-6 text-gray-500">
              Loading wishlist...
            </div>
          ) : products.length === 0 ? (
            <div className="text-center py-16">
              <Heart size={48} className="mx-auto mb-4 opacity-40" />
              <p className="mb-6 text-gray-600 dark:text-gray-400">
                Your wishlist is empty. Tap the heart on any product to save it.
              </p>
              <Link href="/products" className="btn-primary">
                Browse Products
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {products.map((product) => (
                <div
                  key={product._id}
                  className="flex flex-col border border-gray-200 dark:border-gray-800 rounded-2xl p-4"
                >
                  <Link href={`/products/${product.slug}`}>
                    <div className="relative aspect-square bg-gray-100 dark:bg-gray-900 rounded-xl overflow-hidden mb-4">
                      <Image
                        src={product.images?.[0] || "/images/shoe-1.jpg"}
                        alt={product.name}
                        fill
                        className="object-contain p-4"
                      />
                    </div>
                    <h3 className="font-semibold line-clamp-2">
                      {product.name}
                    </h3>
                  </Link>

                  <p className="font-bold mt-2 mb-4">
                    {formatPrice(
                      product.discountPrice > 0
                        ? product.discountPrice
                        : product.price
                    )}
                  </p>

                  <div className="mt-auto space-y-2">
                    <button
                      onClick={() =>
                        addToCart(
                          product,
                          1,
                          product.sizes?.[0] ?? "",
                          product.colors?.[0] ?? ""
                        )
                      }
                      disabled={product.stock === 0}
                      className="btn-primary w-full text-sm disabled:opacity-50"
                    >
                      {product.stock === 0 ? "Out of Stock" : "Add to Cart"}
                    </button>
                    <button
                      onClick={() => remove(product._id)}
                      className="w-full text-sm font-semibold text-red-600 hover:underline"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <Footer />
    </main>
  );
}
