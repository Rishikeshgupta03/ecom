"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import axios from "axios";
import { Pencil, Plus, Trash2, Upload, X } from "lucide-react";
import { useAuthStore } from "@/store/useAuthStore";
import { Product } from "@/types";
import { formatPrice } from "@/lib/utils/validators";

interface ProductFormState {
  name: string;
  description: string;
  category: string;
  brand: string;
  price: string;
  discountPrice: string;
  images: string;
  sizeStock: string;
  colors: string;
  material: string;
  closure: string;
  occasion: string;
  sku: string;
  weight: string;
  featured: boolean;
  bestSeller: boolean;
}

const emptyForm: ProductFormState = {
  name: "",
  description: "",
  category: "casual",
  brand: "STEPX",
  price: "",
  discountPrice: "",
  images: "/images/shoe-1.jpg",
  sizeStock: "6:4, 7:6, 8:6, 9:4, 10:2, 11:2",
  colors: "Black",
  material: "",
  closure: "",
  occasion: "",
  sku: "",
  weight: "",
  featured: false,
  bestSeller: false,
};

function toForm(product: Product): ProductFormState {
  return {
    name: product.name,
    description: product.description,
    category: product.category,
    brand: product.brand || "STEPX",
    price: String(product.price),
    discountPrice: String(product.discountPrice || 0),
    images: (product.images || []).join(", "),
    sizeStock: (product.sizeStock?.length
      ? product.sizeStock
      : (product.sizes || []).map((size) => ({ size, stock: 0 }))
    )
      .map((entry) => `${entry.size}:${entry.stock}`)
      .join(", "),
    colors: (product.colors || []).join(", "),
    material: product.material || "",
    closure: product.closure || "",
    occasion: product.occasion || "",
    sku: product.sku || "",
    weight: product.weight ? String(product.weight) : "",
    featured: product.featured,
    bestSeller: product.bestSeller,
  };
}

function parseSizeStock(value: string) {
  return value
    .split(",")
    .map((part) => {
      const [size, stock] = part.split(":");
      return {
        size: (size || "").trim(),
        stock: Math.max(0, Math.floor(Number(stock || 0)) || 0),
      };
    })
    .filter((entry) => entry.size);
}

function splitList(value: string): string[] {
  return value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

export default function AdminProductsPage() {
  const { token } = useAuthStore();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<ProductFormState>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");

  const authHeaders = { Authorization: `Bearer ${token}` };

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await axios.get("/api/products?limit=200&sort=-createdAt");
      setProducts(response.data.data || []);
    } catch (err: any) {
      setError(err.response?.data?.message || "Could not load products.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  const openCreate = () => {
    setEditingId(null);
    setForm(emptyForm);
    setFormError("");
    setShowForm(true);
  };

  const openEdit = (product: Product) => {
    setEditingId(product._id);
    setForm(toForm(product));
    setFormError("");
    setShowForm(true);
  };

  const closeForm = () => {
    setShowForm(false);
    setEditingId(null);
    setFormError("");
  };

  const update = (key: keyof ProductFormState, value: string | boolean) => {
    setForm((current) => ({ ...current, [key]: value }));
  };

  const handleUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setUploadError("");

    try {
      const data = new FormData();
      data.append("file", file);

      const response = await axios.post("/api/admin/upload", data, {
        headers: authHeaders,
      });

      const url: string = response.data.data.url;

      setForm((current) => ({
        ...current,
        images: current.images.trim()
          ? `${current.images}, ${url}`
          : url,
      }));
    } catch (err: any) {
      setUploadError(err.response?.data?.message || "Could not upload image.");
    } finally {
      setUploading(false);
      event.target.value = "";
    }
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setFormError("");

    const sizeStock = parseSizeStock(form.sizeStock);

    const payload = {
      name: form.name.trim(),
      description: form.description.trim(),
      category: form.category.trim() || "casual",
      brand: form.brand.trim() || "STEPX",
      price: Number(form.price),
      discountPrice: Number(form.discountPrice || 0),
      images: splitList(form.images),
      sizeStock,
      colors: splitList(form.colors),
      material: form.material.trim(),
      closure: form.closure.trim(),
      occasion: form.occasion.trim(),
      sku: form.sku.trim(),
      weight: Number(form.weight || 0),
      featured: form.featured,
      bestSeller: form.bestSeller,
    };

    if (!payload.name || !payload.description) {
      setFormError("Name and description are required.");
      setSaving(false);
      return;
    }

    if (Number.isNaN(payload.price) || Number.isNaN(payload.weight)) {
      setFormError("Price and weight must be numbers.");
      setSaving(false);
      return;
    }

    if (sizeStock.length === 0) {
      setFormError("Add at least one size with its stock (for example 8:5).");
      setSaving(false);
      return;
    }

    if (payload.images.length === 0) {
      setFormError("At least one image path is required.");
      setSaving(false);
      return;
    }

    try {
      if (editingId) {
        await axios.put(`/api/admin/products/${editingId}`, payload, {
          headers: authHeaders,
        });
        setNotice("Product updated.");
      } else {
        await axios.post("/api/admin/products", payload, {
          headers: authHeaders,
        });
        setNotice("Product created.");
      }

      closeForm();
      await fetchProducts();
    } catch (err: any) {
      setFormError(
        err.response?.data?.message || "Could not save this product."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (product: Product) => {
    if (!window.confirm(`Delete "${product.name}"? This cannot be undone.`)) {
      return;
    }

    setError("");

    try {
      await axios.delete(`/api/admin/products/${product._id}`, {
        headers: authHeaders,
      });
      setNotice("Product deleted.");
      await fetchProducts();
    } catch (err: any) {
      setError(err.response?.data?.message || "Could not delete this product.");
    }
  };

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-4xl font-black">Products</h1>
          <p className="text-gray-500 text-sm mt-1">
            {products.length} product{products.length === 1 ? "" : "s"} in the store
          </p>
        </div>

        <button onClick={openCreate} className="btn-primary flex items-center gap-2">
          <Plus size={18} /> Add Product
        </button>
      </div>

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

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="mb-8 rounded-2xl border border-gray-200 dark:border-gray-800 p-6"
        >
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold">
              {editingId ? "Edit product" : "New product"}
            </h2>
            <button type="button" onClick={closeForm} aria-label="Close form">
              <X size={20} />
            </button>
          </div>

          {formError && (
            <div className="mb-4 p-3 rounded-lg bg-red-100 dark:bg-red-900/20 text-red-600 dark:text-red-400 text-sm">
              {formError}
            </div>
          )}

          <div className="grid md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className="block text-sm font-semibold mb-2">Name</label>
              <input
                value={form.name}
                onChange={(event) => update("name", event.target.value)}
                className="w-full px-4 py-3 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900"
                placeholder="STEPX Urban Runner"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-sm font-semibold mb-2">
                Description
              </label>
              <textarea
                value={form.description}
                onChange={(event) => update("description", event.target.value)}
                rows={3}
                className="w-full px-4 py-3 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900"
                placeholder="What makes this shoe special..."
              />
            </div>

            <div>
              <label className="block text-sm font-semibold mb-2">Category</label>
              <input
                value={form.category}
                onChange={(event) => update("category", event.target.value)}
                className="w-full px-4 py-3 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900"
                placeholder="casual"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold mb-2">Brand</label>
              <input
                value={form.brand}
                onChange={(event) => update("brand", event.target.value)}
                className="w-full px-4 py-3 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900"
                placeholder="STEPX"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold mb-2">
                Price (₹)
              </label>
              <input
                type="number"
                min="0"
                value={form.price}
                onChange={(event) => update("price", event.target.value)}
                className="w-full px-4 py-3 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900"
                placeholder="2999"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold mb-2">
                Discount price (₹, 0 = none)
              </label>
              <input
                type="number"
                min="0"
                value={form.discountPrice}
                onChange={(event) => update("discountPrice", event.target.value)}
                className="w-full px-4 py-3 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900"
                placeholder="2499"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-sm font-semibold mb-2">
                Images (comma separated paths or URLs)
              </label>
              <input
                value={form.images}
                onChange={(event) => update("images", event.target.value)}
                className="w-full px-4 py-3 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900"
                placeholder="/images/shoe-1.jpg"
              />

              <div className="mt-3 flex flex-wrap items-center gap-3">
                <label className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-700 text-sm font-semibold cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-900">
                  <Upload size={16} />
                  {uploading ? "Uploading..." : "Upload image"}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    onChange={handleUpload}
                    disabled={uploading}
                    className="hidden"
                  />
                </label>
                <span className="text-xs text-gray-500">
                  JPG, PNG, WebP or GIF · max 5 MB
                </span>
              </div>

              {uploadError && (
                <p className="text-sm text-red-600 mt-2">{uploadError}</p>
              )}

              {splitList(form.images).length > 0 && (
                <div className="flex flex-wrap gap-2 mt-3">
                  {splitList(form.images)
                    .slice(0, 4)
                    .map((src) => (
                      <div
                        key={src}
                        className="relative w-16 h-16 rounded-lg bg-gray-100 dark:bg-gray-900 overflow-hidden"
                      >
                        <Image
                          src={src}
                          alt="Product image preview"
                          fill
                          className="object-contain p-1"
                          unoptimized
                        />
                      </div>
                    ))}
                </div>
              )}
            </div>

            <div className="md:col-span-2">
              <label className="block text-sm font-semibold mb-2">
                Sizes &amp; stock
              </label>
              <input
                value={form.sizeStock}
                onChange={(event) => update("sizeStock", event.target.value)}
                className="w-full px-4 py-3 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900"
                placeholder="6:4, 7:6, 8:6, 9:4, 10:2"
              />
              <p className="text-xs text-gray-500 mt-1">
                Format: size:stock, separated by commas. A size with stock 0 is
                shown as sold out on the storefront.
              </p>
            </div>

            <div>
              <label className="block text-sm font-semibold mb-2">
                Colours (comma separated)
              </label>
              <input
                value={form.colors}
                onChange={(event) => update("colors", event.target.value)}
                className="w-full px-4 py-3 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold mb-2">SKU</label>
              <input
                value={form.sku}
                onChange={(event) => update("sku", event.target.value)}
                className="w-full px-4 py-3 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900"
                placeholder="SX-URB-001"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold mb-2">
                Upper material
              </label>
              <input
                value={form.material}
                onChange={(event) => update("material", event.target.value)}
                className="w-full px-4 py-3 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900"
                placeholder="Mesh / Leather"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold mb-2">Closure</label>
              <input
                value={form.closure}
                onChange={(event) => update("closure", event.target.value)}
                className="w-full px-4 py-3 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900"
                placeholder="Lace-up / Slip-on"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold mb-2">Occasion</label>
              <input
                value={form.occasion}
                onChange={(event) => update("occasion", event.target.value)}
                className="w-full px-4 py-3 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900"
                placeholder="Casual / Formal / Sports"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold mb-2">
                Weight (grams)
              </label>
              <input
                type="number"
                min="0"
                value={form.weight}
                onChange={(event) => update("weight", event.target.value)}
                className="w-full px-4 py-3 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900"
                placeholder="650"
              />
            </div>

            <label className="flex items-center gap-2 text-sm font-semibold">
              <input
                type="checkbox"
                checked={form.featured}
                onChange={(event) => update("featured", event.target.checked)}
                className="h-4 w-4"
              />
              Featured on home page
            </label>

            <label className="flex items-center gap-2 text-sm font-semibold">
              <input
                type="checkbox"
                checked={form.bestSeller}
                onChange={(event) => update("bestSeller", event.target.checked)}
                className="h-4 w-4"
              />
              Mark as best seller
            </label>
          </div>

          <div className="flex gap-3 mt-6">
            <button type="submit" disabled={saving} className="btn-primary disabled:opacity-50">
              {saving ? "Saving..." : editingId ? "Save changes" : "Create product"}
            </button>
            <button
              type="button"
              onClick={closeForm}
              className="px-6 py-3 rounded-lg border border-gray-300 dark:border-gray-700 font-semibold"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="border border-gray-200 dark:border-gray-800 rounded-2xl p-6 text-gray-500">
          Loading products...
        </div>
      ) : products.length === 0 ? (
        <div className="border border-gray-200 dark:border-gray-800 rounded-2xl p-6 text-gray-500">
          No products yet. Add your first product to get started.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-gray-200 dark:border-gray-800">
          <table className="w-full min-w-[720px] text-sm">
            <thead className="bg-gray-50 dark:bg-gray-900 text-left">
              <tr>
                <th className="p-4 font-semibold">Product</th>
                <th className="p-4 font-semibold">Category</th>
                <th className="p-4 font-semibold">Price</th>
                <th className="p-4 font-semibold">Stock</th>
                <th className="p-4 font-semibold">Flags</th>
                <th className="p-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {products.map((product) => (
                <tr
                  key={product._id}
                  className="border-t border-gray-100 dark:border-gray-800"
                >
                  <td className="p-4">
                    <div className="flex items-center gap-3">
                      <div className="relative w-12 h-12 rounded-lg bg-gray-100 dark:bg-gray-900 overflow-hidden shrink-0">
                        <Image
                          src={product.images?.[0] || "/images/shoe-1.jpg"}
                          alt={product.name}
                          fill
                          className="object-contain p-1"
                        />
                      </div>
                      <div>
                        <p className="font-semibold">{product.name}</p>
                        <p className="text-gray-500 text-xs">{product.slug}</p>
                      </div>
                    </div>
                  </td>
                  <td className="p-4 capitalize">{product.category}</td>
                  <td className="p-4">
                    {product.discountPrice > 0 ? (
                      <span>
                        <span className="font-semibold">
                          {formatPrice(product.discountPrice)}
                        </span>
                        <span className="text-gray-400 line-through ml-2 text-xs">
                          {formatPrice(product.price)}
                        </span>
                      </span>
                    ) : (
                      <span className="font-semibold">
                        {formatPrice(product.price)}
                      </span>
                    )}
                  </td>
                  <td className="p-4">
                    <span
                      className={
                        product.stock === 0
                          ? "text-red-600 font-semibold"
                          : product.stock <= 5
                          ? "text-yellow-600 font-semibold"
                          : ""
                      }
                    >
                      {product.stock}
                    </span>
                  </td>
                  <td className="p-4 text-xs text-gray-500">
                    {product.featured && <span className="block">Featured</span>}
                    {product.bestSeller && <span className="block">Best seller</span>}
                    {!product.featured && !product.bestSeller && "—"}
                  </td>
                  <td className="p-4">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        onClick={() => openEdit(product)}
                        className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-900"
                        aria-label={`Edit ${product.name}`}
                      >
                        <Pencil size={16} />
                      </button>
                      <button
                        onClick={() => handleDelete(product)}
                        className="p-2 rounded-lg text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20"
                        aria-label={`Delete ${product.name}`}
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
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
