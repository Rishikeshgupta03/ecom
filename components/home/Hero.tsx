"use client";

import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";

const promises = [
  { title: "Free shipping", note: "On orders above ₹500" },
  { title: "7-day exchange", note: "Free size exchange" },
  { title: "Cash on delivery", note: "Pay when it arrives" },
];

export default function Hero() {
  return (
    <section className="pt-32 pb-20">
      <div className="container-custom">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          <div>
            <span className="text-sm uppercase tracking-[0.3em] text-gray-500">
              Men&apos;s footwear · UK 6-11
            </span>

            <h1 className="text-5xl md:text-7xl font-black leading-none mt-4">
              WALK
              <br />
              BEYOND
              <br />
              LIMITS
            </h1>

            <p className="mt-6 text-lg text-gray-600 dark:text-gray-400 max-w-lg">
              Premium men&apos;s shoes for the office, the street and everything in
              between. Built for comfort that lasts all day.
            </p>

            <div className="flex flex-wrap gap-4 mt-8">
              <Link href="/products" className="btn-primary">
                Shop all shoes
              </Link>

              <Link href="/products?sort=-bestSeller" className="btn-secondary">
                Best sellers
              </Link>
            </div>

            <div className="grid grid-cols-3 gap-4 mt-12 max-w-lg">
              {promises.map((promise) => (
                <div key={promise.title}>
                  <p className="text-sm font-bold">{promise.title}</p>
                  <p className="text-xs text-gray-500 mt-1">{promise.note}</p>
                </div>
              ))}
            </div>
          </div>

          <motion.div
            animate={{ y: [0, -15, 0] }}
            transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
            className="relative"
          >
            <div className="absolute inset-0 blur-3xl bg-gray-300 dark:bg-gray-700 rounded-full opacity-40" />

            <Image
              src="/images/hero-shoe.png"
              alt="STEPX men's shoe"
              width={800}
              height={800}
              priority
              className="relative z-10 object-contain w-full h-auto"
            />
          </motion.div>
        </div>
      </div>
    </section>
  );
}
