"use client";

import Image from "next/image";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Star, SlidersHorizontal, X } from "lucide-react";
import { Navbar } from "@/components/common/Navbar";
import { Footer } from "@/components/common/Footer";
import { Product } from "@/types";
import { formatPrice } from "@/lib/utils/validators";
import axios from "axios";

interface FilterOptions {
  brands: string[];
  colors: string[];
  categories: string[];
  sizes: string[];
  minPrice: number;
  maxPrice: number;
}

const EMPTY_FILTERS: FilterOptions = {
  brands: [],
  colors: [],
  categories: [],
  sizes: [],
  minPrice: 0,
  maxPrice: 0,
};

const SORTS = [
  { value: "-createdAt", label: "Newest first" },
  { value: "-bestSeller", label: "Popular" },
  { value: "-rating", label: "Top rated" },
  { value: "price", label: "Price: low to high" },
  { value: "-price", label: "Price: high to low" },
  { value: "-discountPrice", label: "Biggest discount" },
];

function titleCase(value: string) {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [filters, setFilters] = useState<FilterOptions>(EMPTY_FILTERS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showFilters, setShowFilters] = useState(false);

  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("-createdAt");
  const [category, setCategory] = useState("all");
  const [brand, setBrand] = useState("all");
  const [size, setSize] = useState("all");
  const [color, setColor] = useState("all");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  useEffect(() => {
    const loadFilters = async () => {
      try {
        const response = await axios.get("/api/products/filters");
        setFilters(response.data.data || EMPTY_FILTERS);
      } catch (err) {
        console.error("Error fetching filters:", err);
      }
    };

    loadFilters();
  }, []);

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const params = new URLSearchParams({
        sort,
        limit: "12",
        page: String(page),
      });

      if (search.trim()) params.append("search", search.trim());
      if (minPrice) params.append("minPrice", minPrice);
      if (maxPrice) params.append("maxPrice", maxPrice);
      if (category !== "all") params.append("category", category);
      if (brand !== "all") params.append("brand", brand);
      if (size !== "all") params.append("size", size);
      if (color !== "all") params.append("color", color);

      const response = await axios.get(`/api/products?${params.toString()}`);
      setProducts(response.data.data || []);
      setTotalPages(response.data.pagination?.pages || 1);
      setTotal(response.data.pagination?.total || 0);
    } catch (err) {
      console.error("Error fetching products:", err);
      setProducts([]);
      setTotal(0);
      setError("Could not load products. Please refresh the page.");
    } finally {
      setLoading(false);
    }
  }, [sort, search, minPrice, maxPrice, category, brand, size, color, page]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  const resetPage = () => setPage(1);

  const clearFilters = () => {
    setSearch("");
    setCategory("all");
    setBrand("all");
    setSize("all");
    setColor("all");
    setMinPrice("");
    setMaxPrice("");
    setSort("-createdAt");
    resetPage();
  };

  const activeFilters = [
    category !== "all" ? { label: titleCase(category), clear: () => setCategory("all") } : null,
    brand !== "all" ? { label: brand, clear: () => setBrand("all") } : null,
    size !== "all" ? { label: `Size ${size}`, clear: () => setSize("all") } : null,
    color !== "all" ? { label: color, clear: () => setColor("all") } : null,
    minPrice ? { label: `Min ₹${minPrice}`, clear: () => setMinPrice("") } : null,
    maxPrice ? { label: `Max ₹${maxPrice}`, clear: () => setMaxPrice("") } : null,
    search ? { label: `"${search}"`, clear: () => setSearch("") } : null,
  ].filter(Boolean) as Array<{ label: string; clear: () => void }>;

  return (
    <main className="min-h-screen bg-white dark:bg-black">
      <Navbar />

      <div className="pt-24 pb-20">
        <div className="container-custom">
          <nav className="mb-4 flex items-center gap-2 text-sm text-gray-500">
            <Link href="/" className="hover:text-black dark:hover:text-white">
              Home
            </Link>
            <span>/</span>
            <span className="text-black dark:text-white">Men&apos;s shoes</span>
          </nav>

          <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
            <div>
              <h1 className="text-heading-lg">Men&apos;s Shoes</h1>
              <p className="text-gray-500 mt-1">
                {loading ? "Loading..." : `${total} product${total === 1 ? "" : "s"}`}
              </p>
            </div>

            <button
              type="button"
              onClick={() => setShowFilters((open) => !open)}
              className="lg:hidden inline-flex items-center gap-2 px-4 py-2 border border-gray-300 dark:border-gray-700 rounded-lg text-sm font-semibold"
            >
              <SlidersHorizontal size={16} />
              {showFilters ? "Hide filters" : "Filters"}
            </button>
          </div>

          <div className="grid lg:grid-cols-[260px_1fr] gap-8">
            {/* Filters */}
            <aside
              className={`${showFilters ? "block" : "hidden"} lg:block space-y-6 h-fit lg:sticky lg:top-24`}
            >
              <div>
                <label className="block text-sm font-semibold mb-2">Search</label>
                <input
                  type="search"
                  placeholder="Search shoes..."
                  value={search}
                  onChange={(event) => {
                    setSearch(event.target.value);
                    resetPage();
                  }}
                  className="w-full px-4 py-3 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold mb-2">Category</label>
                <div className="space-y-2 text-sm">
                  {["all", ...filters.categories].map((option) => (
                    <label key={option} className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="radio"
                        name="category"
                        checked={category === option}
                        onChange={() => {
                          setCategory(option);
                          resetPage();
                        }}
                      />
                      {option === "all" ? "All categories" : titleCase(option)}
                    </label>
                  ))}
                </div>
              </div>

              {filters.sizes.length > 0 && (
                <div>
                  <label className="block text-sm font-semibold mb-2">Size (UK)</label>
                  <div className="flex flex-wrap gap-2">
                    {["all", ...filters.sizes].map((option) => (
                      <button
                        key={option}
                        type="button"
                        onClick={() => {
                          setSize(option);
                          resetPage();
                        }}
                        className={`min-w-10 px-3 py-2 rounded-lg text-sm border transition ${
                          size === option
                            ? "bg-black text-white dark:bg-white dark:text-black border-black dark:border-white"
                            : "border-gray-300 dark:border-gray-700 hover:border-black dark:hover:border-white"
                        }`}
                      >
                        {option === "all" ? "All" : option}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {filters.colors.length > 0 && (
                <div>
                  <label className="block text-sm font-semibold mb-2">Colour</label>
                  <select
                    value={color}
                    onChange={(event) => {
                      setColor(event.target.value);
                      resetPage();
                    }}
                    className="w-full px-4 py-3 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-sm"
                  >
                    <option value="all">All colours</option>
                    {filters.colors.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {filters.brands.length > 0 && (
                <div>
                  <label className="block text-sm font-semibold mb-2">Brand</label>
                  <select
                    value={brand}
                    onChange={(event) => {
                      setBrand(event.target.value);
                      resetPage();
                    }}
                    className="w-full px-4 py-3 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-sm"
                  >
                    <option value="all">All brands</option>
                    {filters.brands.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="block text-sm font-semibold mb-2">Price (₹)</label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    placeholder={String(filters.minPrice || 0)}
                    value={minPrice}
                    onChange={(event) => {
                      setMinPrice(event.target.value);
                      resetPage();
                    }}
                    className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-sm"
                  />
                  <span className="text-gray-400">–</span>
                  <input
                    type="number"
                    placeholder={String(filters.maxPrice || 0)}
                    value={maxPrice}
                    onChange={(event) => {
                      setMaxPrice(event.target.value);
                      resetPage();
                    }}
                    className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-sm"
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={clearFilters}
                className="w-full px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-700 text-sm font-semibold hover:bg-gray-50 dark:hover:bg-gray-900"
              >
                Clear all filters
              </button>
            </aside>

            {/* Results */}
            <div>
              <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
                <div className="flex flex-wrap gap-2">
                  {activeFilters.map((filter) => (
                    <button
                      key={filter.label}
                      type="button"
                      onClick={filter.clear}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-gray-100 dark:bg-gray-900 text-xs font-semibold"
                    >
                      {filter.label}
                      <X size={12} />
                    </button>
                  ))}
                </div>

                <select
                  value={sort}
                  onChange={(event) => {
                    setSort(event.target.value);
                    resetPage();
                  }}
                  className="px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-sm"
                  aria-label="Sort products"
                >
                  {SORTS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>

              {error && (
                <div className="mb-6 p-4 rounded-xl bg-red-100 dark:bg-red-900/20 text-red-600 dark:text-red-400 text-sm">
                  {error}
                </div>
              )}

              {loading ? (
                <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
                  {[...Array(6)].map((_, index) => (
                    <div
                      key={index}
                      className="aspect-square rounded-lg bg-gray-100 dark:bg-gray-900 animate-pulse"
                    />
                  ))}
                </div>
              ) : products.length > 0 ? (
                <>
                  <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 mb-12">
                    {products.map((product) => (
                      <ProductCard key={product._id} product={product} />
                    ))}
                  </div>

                  {totalPages > 1 && (
                    <div className="flex items-center justify-center gap-2">
                      <button
                        onClick={() => setPage(page - 1)}
                        disabled={page === 1}
                        className="px-4 py-2 border border-gray-300 dark:border-gray-700 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-900 disabled:opacity-40"
                      >
                        Previous
                      </button>
                      {[...Array(totalPages)].map((_, index) => (
                        <button
                          key={index + 1}
                          onClick={() => setPage(index + 1)}
                          className={`px-4 py-2 rounded-lg transition-colors ${
                            page === index + 1
                              ? "bg-black text-white dark:bg-white dark:text-black"
                              : "border border-gray-300 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-900"
                          }`}
                        >
                          {index + 1}
                        </button>
                      ))}
                      <button
                        onClick={() => setPage(page + 1)}
                        disabled={page === totalPages}
                        className="px-4 py-2 border border-gray-300 dark:border-gray-700 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-900 disabled:opacity-40"
                      >
                        Next
                      </button>
                    </div>
                  )}
                </>
              ) : (
                <div className="text-center py-20 border border-dashed border-gray-300 dark:border-gray-700 rounded-2xl">
                  <p className="font-semibold mb-2">No shoes match these filters</p>
                  <p className="text-sm text-gray-500 mb-6">
                    Try removing a filter or searching for something else.
                  </p>
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="btn-primary"
                  >
                    Clear filters
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <Footer />
    </main>
  );
}

function ProductCard({ product }: { product: Product }) {
  const price = product.discountPrice > 0 ? product.discountPrice : product.price;
  const discount =
    product.discountPrice > 0
      ? Math.round(((product.price - product.discountPrice) / product.price) * 100)
      : 0;

  const availableSizes =
    product.sizeStock?.filter((entry) => entry.stock > 0).length ??
    product.sizes?.length ??
    0;

  return (
    <motion.div whileHover={{ y: -4 }} className="group flex flex-col">
      <Link href={`/products/${product.slug}`} className="block">
        <div className="aspect-square bg-gray-100 dark:bg-gray-900 rounded-lg overflow-hidden mb-4 relative">
          <Image
            src={product.images?.[0] || "/images/shoe-1.jpg"}
            alt={product.name}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 33vw"
            className="object-contain p-4 group-hover:scale-105 transition-transform duration-500"
          />
          {discount > 0 && (
            <span className="absolute top-3 left-3 bg-black text-white text-[11px] font-bold px-2 py-1 rounded">
              {discount}% OFF
            </span>
          )}
          {availableSizes === 0 && (
            <span className="absolute inset-x-0 bottom-0 bg-white/90 dark:bg-black/80 text-center text-xs font-semibold py-2">
              Sold out
            </span>
          )}
        </div>

        <p className="text-xs uppercase tracking-wide text-gray-500 mb-1">
          {product.brand || "STEPX"}
        </p>
        <h3 className="font-semibold mb-2 line-clamp-2 group-hover:opacity-70 transition-opacity">
          {product.name}
        </h3>

        <div className="flex items-center gap-2 mb-2">
          <span className="font-bold">{formatPrice(price)}</span>
          {discount > 0 && (
            <span className="text-sm text-gray-500 line-through">
              {formatPrice(product.price)}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1 text-sm text-gray-500">
          <Star size={14} className="fill-yellow-400 text-yellow-400" />
          {product.rating > 0 ? product.rating.toFixed(1) : "New"}
          <span>·</span>
          <span>
            {product.reviewCount} review{product.reviewCount === 1 ? "" : "s"}
          </span>
        </div>
      </Link>

      <Link
        href={`/products/${product.slug}`}
        className="btn-primary mt-4 w-full text-sm text-center"
      >
        {availableSizes === 0 ? "View product" : "Select size"}
      </Link>
    </motion.div>
  );
}
