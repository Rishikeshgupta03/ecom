"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import axios from "axios";
import { Product } from "@/types";
import { formatPrice } from "@/lib/utils/validators";

export default function BestSellers() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const response = await axios.get(
          "/api/products?sort=-bestSeller&limit=3"
        );
        setProducts(response.data.data || []);
      } catch (error) {
        console.error("Error loading best sellers:", error);
      } finally {
        setLoading(false);
      }
    };

    load();
  }, []);

  if (loading) {
    return (
      <section className="py-20 bg-gray-50 dark:bg-gray-950">
        <div className="container-custom">
          <h2 className="text-4xl font-bold mb-10">Best sellers</h2>
          <div className="grid md:grid-cols-3 gap-8">
            {[...Array(3)].map((_, index) => (
              <div
                key={index}
                className="aspect-square rounded-2xl bg-gray-200/60 dark:bg-gray-900 animate-pulse"
              />
            ))}
          </div>
        </div>
      </section>
    );
  }

  if (products.length === 0) return null;

  return (
    <section className="py-20 bg-gray-50 dark:bg-gray-950">
      <div className="container-custom">
        <div className="flex items-center justify-between mb-10 gap-4">
          <h2 className="text-4xl font-bold">Best sellers</h2>
          <Link href="/products" className="text-sm font-semibold hover:underline shrink-0">
            View all
          </Link>
        </div>

        <div className="grid md:grid-cols-3 gap-8">
          {products.map((product) => {
            const price =
              product.discountPrice > 0 ? product.discountPrice : product.price;

            return (
              <motion.div
                key={product._id}
                whileHover={{ scale: 1.02 }}
                className="bg-white dark:bg-black rounded-2xl overflow-hidden shadow-lg flex flex-col"
              >
                <Link href={`/products/${product.slug}`} className="block">
                  <div className="relative aspect-square">
                    <span className="absolute top-4 left-4 z-20 bg-black text-white px-3 py-1 text-xs rounded-full">
                      Best seller
                    </span>

                    <Image
                      src={product.images?.[0] || "/images/shoe-1.jpg"}
                      alt={product.name}
                      fill
                      sizes="(max-width: 768px) 100vw, 33vw"
                      className="object-contain p-6"
                    />
                  </div>
                </Link>

                <div className="p-6 flex flex-col flex-1">
                  <Link href={`/products/${product.slug}`} className="hover:underline">
                    <h3 className="font-semibold text-lg line-clamp-2">
                      {product.name}
                    </h3>
                  </Link>

                  <div className="flex items-center gap-2 mt-2">
                    <p className="font-bold">{formatPrice(price)}</p>
                    {product.discountPrice > 0 && (
                      <p className="text-sm text-gray-500 line-through">
                        {formatPrice(product.price)}
                      </p>
                    )}
                  </div>

                  <Link
                    href={`/products/${product.slug}`}
                    className="btn-primary mt-4 w-full text-center text-sm"
                  >
                    Select size
                  </Link>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
