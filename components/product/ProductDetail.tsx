"use client";

import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  Star,
  Heart,
  Minus,
  Plus,
  Truck,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import { Product, Review } from "@/types";
import { useCartStore } from "@/store/useCartStore";
import { useAuthStore } from "@/store/useAuthStore";
import { formatPrice } from "@/lib/utils/validators";
import axios from "axios";

interface ProductDetailProps {
  slug: string;
  initialProduct?: Product | null;
}

interface PincodeResult {
  pincode: string;
  serviceable: boolean;
  codAvailable: boolean;
  estimatedDays: string;
  zone: string;
}

export function ProductDetail({ slug, initialProduct }: ProductDetailProps) {
  const router = useRouter();
  const [product, setProduct] = useState<Product | null>(initialProduct || null);
  const [related, setRelated] = useState<Product[]>([]);
  const [loading, setLoading] = useState(!initialProduct);
  const [quantity, setQuantity] = useState(1);
  const [selectedSize, setSelectedSize] = useState("");
  const [selectedColor, setSelectedColor] = useState("");
  const [activeImage, setActiveImage] = useState(0);
  const [addedToCart, setAddedToCart] = useState(false);
  const [cartError, setCartError] = useState("");
  const { addToCart } = useCartStore();
  const { user, token } = useAuthStore();

  const [wishlistIds, setWishlistIds] = useState<string[]>([]);
  const [wishlistBusy, setWishlistBusy] = useState(false);

  const [pincode, setPincode] = useState("");
  const [pinResult, setPinResult] = useState<PincodeResult | null>(null);
  const [pinBusy, setPinBusy] = useState(false);
  const [pinError, setPinError] = useState("");

  const [reviews, setReviews] = useState<Review[]>([]);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState("");
  const [reviewComment, setReviewComment] = useState("");
  const [reviewError, setReviewError] = useState("");
  const [reviewNotice, setReviewNotice] = useState("");
  const [reviewSaving, setReviewSaving] = useState(false);

  useEffect(() => {
    if (initialProduct) return;

    const fetchProduct = async () => {
      try {
        const response = await axios.get(`/api/products/${slug}`);
        setProduct(response.data.data);
      } catch (error) {
        console.error("Error fetching product:", error);
      } finally {
        setLoading(false);
      }
    };

    if (slug) fetchProduct();
  }, [slug, initialProduct]);

  useEffect(() => {
    if (!product) return;

    const fetchRelated = async () => {
      try {
        const response = await axios.get(
          `/api/products?category=${product.category}&limit=4`
        );
        setRelated(
          (response.data.data || []).filter((item: Product) => item._id !== product._id)
        );
      } catch (error) {
        console.error("Error fetching related products:", error);
      }
    };

    fetchRelated();
  }, [product]);

  useEffect(() => {
    if (!slug) return;

    const fetchReviews = async () => {
      try {
        const response = await axios.get(`/api/products/${slug}/reviews`);
        setReviews(response.data.data || []);
      } catch (error) {
        console.error("Error fetching reviews:", error);
      }
    };

    fetchReviews();
  }, [slug]);

  useEffect(() => {
    if (!token) {
      setWishlistIds([]);
      return;
    }

    const fetchWishlist = async () => {
      try {
        const response = await axios.get("/api/wishlist", {
          headers: { Authorization: `Bearer ${token}` },
        });
        setWishlistIds(
          (response.data.data || []).map((item: Product) => String(item._id))
        );
      } catch (error) {
        console.error("Error fetching wishlist:", error);
      }
    };

    fetchWishlist();
  }, [token]);

  const sizeOptions = useMemo(() => {
    if (!product) return [];

    if (product.sizeStock?.length) return product.sizeStock;

    return (product.sizes || []).map((size) => ({ size, stock: product.stock }));
  }, [product]);

  const selectedSizeStock = useMemo(() => {
    if (!product) return 0;
    if (!selectedSize) return product.stock;

    const entry = product.sizeStock?.find((option) => option.size === selectedSize);
    return entry ? entry.stock : product.stock;
  }, [product, selectedSize]);

  const requiresSize = Boolean(product && sizeOptions.length > 0);
  const requiresColor = Boolean(product && product.colors?.length);
  const inWishlist = product
    ? wishlistIds.includes(String(product._id))
    : false;

  const toggleWishlist = async () => {
    if (!product) return;

    if (!token) {
      router.push("/login");
      return;
    }

    setWishlistBusy(true);

    try {
      if (inWishlist) {
        await axios.delete(`/api/wishlist?productId=${product._id}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setWishlistIds((ids) => ids.filter((id) => id !== String(product._id)));
      } else {
        await axios.post(
          "/api/wishlist",
          { productId: product._id },
          { headers: { Authorization: `Bearer ${token}` } }
        );
        setWishlistIds((ids) => [...ids, String(product._id)]);
      }
    } catch (error) {
      console.error("Error updating wishlist:", error);
    } finally {
      setWishlistBusy(false);
    }
  };

  const checkPincode = async () => {
    setPinBusy(true);
    setPinError("");
    setPinResult(null);

    try {
      const response = await axios.post("/api/shipping/check", { pincode });
      setPinResult(response.data.data);
    } catch (err: any) {
      setPinError(
        err.response?.data?.message || "Could not check this pincode"
      );
    } finally {
      setPinBusy(false);
    }
  };

  const handleAddToCart = (): boolean => {
    if (!product) return false;

    if (requiresSize && !selectedSize) {
      setCartError("Please select a size");
      return false;
    }

    if (requiresColor && !selectedColor) {
      setCartError("Please select a colour");
      return false;
    }

    if (selectedSizeStock <= 0) {
      setCartError("This size is sold out");
      return false;
    }

    if (quantity > selectedSizeStock) {
      setCartError(`Only ${selectedSizeStock} left in this size`);
      return false;
    }

    setCartError("");
    addToCart(product, quantity, selectedSize, selectedColor);
    setAddedToCart(true);
    setTimeout(() => setAddedToCart(false), 2000);
    return true;
  };

  const handleBuyNow = () => {
    if (handleAddToCart()) {
      setTimeout(() => router.push("/checkout"), 300);
    }
  };

  const handleReviewSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setReviewError("");
    setReviewNotice("");

    if (!token) {
      router.push("/login");
      return;
    }

    setReviewSaving(true);

    try {
      await axios.post(
        `/api/products/${slug}/reviews`,
        {
          rating: reviewRating,
          title: reviewTitle.trim(),
          comment: reviewComment.trim(),
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      const [reviewsResponse, productResponse] = await Promise.all([
        axios.get(`/api/products/${slug}/reviews`),
        axios.get(`/api/products/${slug}`),
      ]);

      setReviews(reviewsResponse.data.data || []);
      setProduct(productResponse.data.data);
      setReviewTitle("");
      setReviewComment("");
      setReviewRating(5);
      setReviewNotice("Thanks! Your review has been saved.");
    } catch (err: any) {
      setReviewError(err.response?.data?.message || "Could not save your review.");
    } finally {
      setReviewSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="grid md:grid-cols-2 gap-12 animate-pulse">
        <div className="aspect-square rounded-2xl bg-gray-100 dark:bg-gray-900" />
        <div className="space-y-4">
          <div className="h-8 w-2/3 rounded bg-gray-100 dark:bg-gray-900" />
          <div className="h-6 w-1/3 rounded bg-gray-100 dark:bg-gray-900" />
          <div className="h-40 rounded bg-gray-100 dark:bg-gray-900" />
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="text-center py-20">
        <p className="mb-6">This product could not be found.</p>
        <Link href="/products" className="btn-primary">
          Browse all shoes
        </Link>
      </div>
    );
  }

  const price =
    product.discountPrice > 0 ? product.discountPrice : product.price;
  const discountPercentage =
    product.discountPrice > 0
      ? Math.round(((product.price - product.discountPrice) / product.price) * 100)
      : 0;

  const specs = [
    { label: "Brand", value: product.brand },
    { label: "Category", value: product.category },
    { label: "Upper material", value: product.material },
    { label: "Closure", value: product.closure },
    { label: "Occasion", value: product.occasion },
    { label: "Weight", value: product.weight ? `${product.weight} g` : "" },
    { label: "SKU", value: product.sku },
  ].filter((spec) => spec.value);

  return (
    <>
      <nav className="mb-8 flex flex-wrap items-center gap-2 text-sm text-gray-500">
        <Link href="/" className="hover:text-black dark:hover:text-white">
          Home
        </Link>
        <span>/</span>
        <Link href="/products" className="hover:text-black dark:hover:text-white">
          Men&apos;s shoes
        </Link>
        <span>/</span>
        <Link
          href={`/products?category=${product.category}`}
          className="capitalize hover:text-black dark:hover:text-white"
        >
          {product.category}
        </Link>
        <span>/</span>
        <span className="text-black dark:text-white">{product.name}</span>
      </nav>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 mb-20">
        {/* Gallery */}
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
          <div className="bg-gray-100 dark:bg-gray-900 rounded-2xl aspect-square relative overflow-hidden">
            <Image
              src={product.images?.[activeImage] || "/images/shoe-1.jpg"}
              alt={product.name}
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-contain p-6"
            />
            {discountPercentage > 0 && (
              <span className="absolute top-4 left-4 bg-black text-white text-xs font-bold px-3 py-1 rounded">
                {discountPercentage}% OFF
              </span>
            )}
          </div>

          {product.images?.length > 1 && (
            <div className="flex gap-3 mt-4">
              {product.images.map((image, index) => (
                <button
                  key={image + index}
                  type="button"
                  onClick={() => setActiveImage(index)}
                  className={`w-20 h-20 rounded-lg overflow-hidden relative border-2 transition ${
                    activeImage === index
                      ? "border-black dark:border-white"
                      : "border-transparent bg-gray-100 dark:bg-gray-900"
                  }`}
                  aria-label={`View image ${index + 1}`}
                >
                  <Image
                    src={image}
                    alt={`${product.name} view ${index + 1}`}
                    fill
                    sizes="80px"
                    className="object-contain p-2"
                  />
                </button>
              ))}
            </div>
          )}
        </motion.div>

        {/* Info */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          <p className="text-xs uppercase tracking-widest text-gray-500 mb-2">
            {product.brand || "STEPX"} · Men
          </p>
          <h1 className="text-3xl font-black mb-3">{product.name}</h1>

          <div className="flex items-center gap-2 mb-5 text-sm">
            <div className="flex gap-1">
              {[...Array(5)].map((_, index) => (
                <Star
                  key={index}
                  size={16}
                  className={
                    index < Math.round(product.rating)
                      ? "fill-yellow-400 text-yellow-400"
                      : "text-gray-300"
                  }
                />
              ))}
            </div>
            <span className="text-gray-500">
              {product.reviewCount > 0
                ? `${product.rating.toFixed(1)} · ${product.reviewCount} reviews`
                : "No reviews yet"}
            </span>
          </div>

          <div className="mb-6 flex items-center gap-3">
            <span className="text-3xl font-bold">{formatPrice(price)}</span>
            {discountPercentage > 0 && (
              <>
                <span className="text-lg text-gray-500 line-through">
                  {formatPrice(product.price)}
                </span>
                <span className="bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400 px-3 py-1 rounded-full text-sm font-semibold">
                  Save {discountPercentage}%
                </span>
              </>
            )}
          </div>

          <p className="text-gray-600 dark:text-gray-400 mb-6">{product.description}</p>

          {/* Size */}
          {requiresSize && (
            <div className="mb-6">
              <div className="flex items-center justify-between mb-2">
                <label className="text-sm font-semibold">
                  Size (UK){selectedSize ? `: ${selectedSize}` : ""}
                </label>
                <Link href="/size-guide" className="text-xs font-semibold underline">
                  Size guide
                </Link>
              </div>

              <div className="flex flex-wrap gap-2">
                {sizeOptions.map((option) => {
                  const soldOut = option.stock <= 0;
                  return (
                    <button
                      key={option.size}
                      type="button"
                      disabled={soldOut}
                      onClick={() => {
                        setSelectedSize(option.size);
                        setQuantity(1);
                        setCartError("");
                      }}
                      className={`relative min-w-12 px-4 py-3 rounded-lg border text-sm font-semibold transition ${
                        selectedSize === option.size
                          ? "bg-black text-white dark:bg-white dark:text-black border-black dark:border-white"
                          : soldOut
                          ? "border-gray-200 dark:border-gray-800 text-gray-300 dark:text-gray-700 cursor-not-allowed"
                          : "border-gray-300 dark:border-gray-700 hover:border-black dark:hover:border-white"
                      }`}
                    >
                      {option.size}
                      {soldOut && (
                        <span className="absolute inset-0 flex items-center justify-center text-[10px] uppercase">
                          Sold out
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {selectedSize && selectedSizeStock > 0 && selectedSizeStock <= 3 && (
                <p className="text-xs text-orange-600 dark:text-orange-400 mt-2 font-semibold">
                  Only {selectedSizeStock} left in size {selectedSize}
                </p>
              )}
            </div>
          )}

          {/* Colour */}
          {requiresColor && (
            <div className="mb-6">
              <label className="block text-sm font-semibold mb-2">
                Colour{selectedColor ? `: ${selectedColor}` : ""}
              </label>
              <div className="flex flex-wrap gap-2">
                {product.colors.map((color) => (
                  <button
                    key={color}
                    type="button"
                    onClick={() => {
                      setSelectedColor(color);
                      setCartError("");
                    }}
                    className={`px-4 py-2 rounded-lg border text-sm transition ${
                      selectedColor === color
                        ? "bg-black text-white dark:bg-white dark:text-black border-black dark:border-white"
                        : "border-gray-300 dark:border-gray-700 hover:border-black dark:hover:border-white"
                    }`}
                  >
                    {color}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Quantity */}
          <div className="mb-6">
            <label className="block text-sm font-semibold mb-2">Quantity</label>
            <div className="flex items-center border border-gray-300 dark:border-gray-700 rounded-lg w-fit">
              <button
                type="button"
                onClick={() => setQuantity(Math.max(1, quantity - 1))}
                className="p-3 hover:bg-gray-100 dark:hover:bg-gray-900"
                aria-label="Decrease quantity"
              >
                <Minus size={16} />
              </button>
              <span className="px-4 py-2 font-semibold">{quantity}</span>
              <button
                type="button"
                onClick={() =>
                  setQuantity(
                    Math.min(
                      Math.max(1, selectedSizeStock || product.stock),
                      quantity + 1
                    )
                  )
                }
                className="p-3 hover:bg-gray-100 dark:hover:bg-gray-900"
                aria-label="Increase quantity"
              >
                <Plus size={16} />
              </button>
            </div>
          </div>

          {cartError && (
            <p className="mb-4 text-sm font-semibold text-red-600">{cartError}</p>
          )}

          <div className="grid grid-cols-2 gap-4 mb-4">
            <button
              type="button"
              onClick={handleAddToCart}
              disabled={
                (requiresSize && !selectedSize) ||
                (requiresColor && !selectedColor) ||
                (selectedSize ? selectedSizeStock <= 0 : product.stock <= 0)
              }
              className="btn-primary disabled:cursor-not-allowed disabled:opacity-50"
            >
              {addedToCart ? "Added ✓" : "Add to cart"}
            </button>
            <button
              type="button"
              onClick={handleBuyNow}
              disabled={product.stock <= 0}
              className="btn-secondary disabled:cursor-not-allowed disabled:opacity-50"
            >
              Buy now
            </button>
          </div>

          <button
            type="button"
            onClick={toggleWishlist}
            disabled={wishlistBusy}
            className="flex items-center gap-2 mb-6 text-sm font-semibold hover:opacity-70 transition disabled:opacity-50"
          >
            <Heart size={18} className={inWishlist ? "fill-red-500 text-red-500" : ""} />
            {inWishlist ? "Saved to wishlist" : "Save to wishlist"}
          </button>

          {/* Delivery check */}
          <div className="border border-gray-200 dark:border-gray-800 rounded-2xl p-4 mb-6">
            <p className="text-sm font-semibold mb-2 flex items-center gap-2">
              <Truck size={16} /> Delivery &amp; COD check
            </p>
            <div className="flex gap-2">
              <input
                value={pincode}
                onChange={(event) =>
                  setPincode(event.target.value.replace(/\D/g, "").slice(0, 6))
                }
                placeholder="Enter 6-digit pincode"
                inputMode="numeric"
                className="flex-1 px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-sm"
              />
              <button
                type="button"
                onClick={checkPincode}
                disabled={pinBusy || pincode.length !== 6}
                className="px-4 py-2 rounded-lg bg-black text-white dark:bg-white dark:text-black text-sm font-semibold disabled:opacity-50"
              >
                {pinBusy ? "Checking..." : "Check"}
              </button>
            </div>

            {pinError && <p className="text-xs text-red-600 mt-2">{pinError}</p>}
            {pinResult && (
              <div className="text-xs mt-3 space-y-1 text-gray-600 dark:text-gray-400">
                <p className="text-green-600 dark:text-green-400 font-semibold">
                  Delivers to {pinResult.pincode} in {pinResult.estimatedDays} days
                </p>
                <p>{pinResult.zone}</p>
                <p>{pinResult.codAvailable ? "Cash on delivery available" : "Prepaid only"}</p>
              </div>
            )}
          </div>

          <div className="space-y-2 text-sm text-gray-600 dark:text-gray-400">
            <p className="flex items-center gap-2">
              <Truck size={15} /> Free shipping on orders above ₹500
            </p>
            <p className="flex items-center gap-2">
              <RefreshCw size={15} /> 7-day easy return or size exchange
            </p>
            <p className="flex items-center gap-2">
              <ShieldCheck size={15} /> 100% original STEPX footwear
            </p>
          </div>

          {specs.length > 0 && (
            <div className="mt-8">
              <h2 className="text-sm font-semibold mb-3">Product details</h2>
              <dl className="text-sm divide-y divide-gray-100 dark:divide-gray-800 border-t border-gray-100 dark:border-gray-800">
                {specs.map((spec) => (
                  <div key={spec.label} className="flex justify-between gap-4 py-2">
                    <dt className="text-gray-500">{spec.label}</dt>
                    <dd className="font-medium text-right">{spec.value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
        </motion.div>
      </div>

      {/* Reviews */}
      <section className="mb-20">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <h2 className="text-heading-md">Customer reviews</h2>
          <span className="text-sm text-gray-500">
            {product.rating > 0 ? product.rating.toFixed(1) : "New"} out of 5 ·{" "}
            {reviews.length} review{reviews.length === 1 ? "" : "s"}
          </span>
        </div>

        <div className="grid lg:grid-cols-2 gap-8">
          <div className="space-y-4">
            {reviews.length === 0 ? (
              <div className="border border-gray-200 dark:border-gray-800 rounded-2xl p-6 text-gray-500">
                No reviews yet. Be the first to review this shoe.
              </div>
            ) : (
              reviews.map((review) => (
                <div
                  key={review._id}
                  className="border border-gray-200 dark:border-gray-800 rounded-2xl p-6"
                >
                  <div className="flex items-center justify-between gap-3 mb-2">
                    <div className="flex gap-1">
                      {[...Array(5)].map((_, index) => (
                        <Star
                          key={index}
                          size={14}
                          className={
                            index < review.rating
                              ? "fill-yellow-400 text-yellow-400"
                              : "text-gray-300"
                          }
                        />
                      ))}
                    </div>
                    <span className="text-xs text-gray-500">
                      {new Date(review.createdAt).toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </span>
                  </div>
                  <h3 className="font-semibold mb-1">{review.title}</h3>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    {review.comment}
                  </p>
                  {review.verified && (
                    <p className="text-xs text-green-600 dark:text-green-400 mt-2 font-semibold">
                      Verified purchase
                    </p>
                  )}
                </div>
              ))
            )}
          </div>

          <div className="border border-gray-200 dark:border-gray-800 rounded-2xl p-6 h-fit">
            <h3 className="text-lg font-bold mb-4">Write a review</h3>

            {!user ? (
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                  Log in to share your experience with this product.
                </p>
                <Link href="/login" className="btn-primary inline-block text-sm">
                  Log in to review
                </Link>
              </div>
            ) : (
              <form onSubmit={handleReviewSubmit} className="space-y-4">
                {reviewError && (
                  <div className="p-3 rounded-lg bg-red-100 dark:bg-red-900/20 text-red-600 dark:text-red-400 text-sm">
                    {reviewError}
                  </div>
                )}
                {reviewNotice && (
                  <div className="p-3 rounded-lg bg-green-100 dark:bg-green-900/20 text-green-700 dark:text-green-400 text-sm">
                    {reviewNotice}
                  </div>
                )}

                <div>
                  <label className="block text-sm font-semibold mb-2">Rating</label>
                  <div className="flex gap-1">
                    {[1, 2, 3, 4, 5].map((value) => (
                      <button
                        key={value}
                        type="button"
                        onClick={() => setReviewRating(value)}
                        aria-label={`${value} star`}
                      >
                        <Star
                          size={22}
                          className={
                            value <= reviewRating
                              ? "fill-yellow-400 text-yellow-400"
                              : "text-gray-300"
                          }
                        />
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-semibold mb-2">Title</label>
                  <input
                    value={reviewTitle}
                    onChange={(event) => setReviewTitle(event.target.value)}
                    className="w-full px-4 py-3 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900"
                    placeholder="Great everyday shoes"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold mb-2">Review</label>
                  <textarea
                    value={reviewComment}
                    onChange={(event) => setReviewComment(event.target.value)}
                    rows={4}
                    className="w-full px-4 py-3 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900"
                    placeholder="How is the fit and comfort?"
                  />
                </div>

                <button
                  type="submit"
                  disabled={reviewSaving}
                  className="btn-primary w-full disabled:opacity-50"
                >
                  {reviewSaving ? "Saving..." : "Submit review"}
                </button>
              </form>
            )}
          </div>
        </div>
      </section>

      {/* Related */}
      {related.length > 0 && (
        <section>
          <h2 className="text-heading-md mb-6">You may also like</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {related.map((item) => (
              <Link key={item._id} href={`/products/${item.slug}`}>
                <motion.div whileHover={{ y: -4 }} className="group">
                  <div className="aspect-square bg-gray-100 dark:bg-gray-900 rounded-lg overflow-hidden mb-4 relative">
                    <Image
                      src={item.images?.[0] || "/images/shoe-1.jpg"}
                      alt={item.name}
                      fill
                      sizes="(max-width: 640px) 100vw, 25vw"
                      className="object-contain p-4 group-hover:scale-105 transition-transform duration-500"
                    />
                  </div>
                  <h3 className="font-semibold mb-1 line-clamp-2">{item.name}</h3>
                  <p className="text-sm text-gray-500">{formatPrice(item.discountPrice > 0 ? item.discountPrice : item.price)}</p>
                </motion.div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </>
  );
}
