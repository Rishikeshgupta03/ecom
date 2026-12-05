"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import axios from "axios";
import { Product } from "@/types";
import { formatPrice } from "@/lib/utils/validators";

export default function FeaturedProducts() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const featured = await axios.get(
          "/api/products?featured=true&limit=4&sort=-createdAt"
        );

        let items: Product[] = featured.data.data || [];

        if (items.length === 0) {
          const newest = await axios.get("/api/products?limit=4");
          items = newest.data.data || [];
        }

        setProducts(items);
      } catch (error) {
        console.error("Error loading featured products:", error);
      } finally {
        setLoading(false);
      }
    };

    load();
  }, []);

  if (loading) {
    return (
      <section className="py-20">
        <div className="container-custom">
          <h2 className="text-4xl font-bold mb-10">Featured collection</h2>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-8">
            {[...Array(4)].map((_, index) => (
              <div
                key={index}
                className="aspect-square rounded-2xl bg-gray-100 dark:bg-gray-900 animate-pulse"
              />
            ))}
          </div>
        </div>
      </section>
    );
  }

  if (products.length === 0) return null;

  return (
    <section className="py-20">
      <div className="container-custom">
        <div className="flex items-center justify-between mb-10 gap-4">
          <h2 className="text-4xl font-bold">Featured collection</h2>

          <Link href="/products" className="text-sm font-semibold hover:underline shrink-0">
            View all
          </Link>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8">
          {products.map((product) => {
            const price =
              product.discountPrice > 0 ? product.discountPrice : product.price;

            return (
              <motion.div
                key={product._id}
                whileHover={{ y: -8 }}
                className="group flex flex-col"
              >
                <Link href={`/products/${product.slug}`} className="block">
                  <div className="relative aspect-square bg-gray-100 dark:bg-gray-900 rounded-2xl overflow-hidden">
                    <Image
                      src={product.images?.[0] || "/images/shoe-1.jpg"}
                      alt={product.name}
                      fill
                      sizes="(max-width: 1024px) 50vw, 25vw"
                      className="object-contain p-6 group-hover:scale-105 transition-transform duration-500"
                    />
                  </div>

                  <h3 className="mt-4 font-semibold text-lg line-clamp-2">
                    {product.name}
                  </h3>

                  <div className="flex items-center gap-2 mt-1">
                    <p className="font-bold">{formatPrice(price)}</p>
                    {product.discountPrice > 0 && (
                      <p className="text-sm text-gray-500 line-through">
                        {formatPrice(product.price)}
                      </p>
                    )}
                  </div>
                </Link>

                <Link
                  href={`/products/${product.slug}`}
                  className="btn-primary mt-4 w-full text-center text-sm"
                >
                  Select size
                </Link>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
