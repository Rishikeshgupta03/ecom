import type { Metadata } from "next";
import mongoose from "mongoose";
import { connectDB } from "@/lib/db/connection";
import ProductModel from "@/lib/db/models/Product";
import { Navbar } from "@/components/common/Navbar";
import { Footer } from "@/components/common/Footer";
import { ProductDetail } from "@/components/product/ProductDetail";
import { Product } from "@/types";

interface PageProps {
  params: Promise<{ id: string }>;
}

function baseUrl(): string {
  return (
    process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"
  ).replace(/\/+$/, "");
}

async function getProduct(id: string): Promise<Product | null> {
  try {
    await connectDB();

    const query = mongoose.Types.ObjectId.isValid(id)
      ? { _id: id }
      : { slug: id };

    const product = await ProductModel.findOne(query).lean();
    if (!product) return null;

    return JSON.parse(JSON.stringify(product)) as Product;
  } catch (error) {
    console.error("Error loading product for SEO:", error);
    return null;
  }
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;
  const product = await getProduct(id);

  if (!product) {
    return {
      title: "Product not found",
      description: "Browse men's casual and formal shoes at STEPX.",
    };
  }

  const price = product.discountPrice > 0 ? product.discountPrice : product.price;
  const image = product.images?.[0];
  const absoluteImage = image?.startsWith("http")
    ? image
    : image
    ? `${baseUrl()}${image}`
    : `${baseUrl()}/images/shoe-1.jpg`;

  const description = `${product.name} for men at ₹${price}. ${product.description}`.slice(
    0,
    300
  );

  return {
    title: `${product.name} - Men's Shoes`,
    description,
    alternates: { canonical: `/products/${product.slug}` },
    openGraph: {
      title: `${product.name} | STEPX`,
      description,
      url: `${baseUrl()}/products/${product.slug}`,
      siteName: "STEPX",
      images: [{ url: absoluteImage, alt: product.name }],
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: `${product.name} | STEPX`,
      description,
      images: [absoluteImage],
    },
  };
}

export default async function ProductPage({ params }: PageProps) {
  const { id } = await params;
  const product = await getProduct(id);

  const jsonLd = product
    ? {
        "@context": "https://schema.org",
        "@type": "Product",
        name: product.name,
        image: product.images?.map((src: string) =>
          src.startsWith("http") ? src : `${baseUrl()}${src}`
        ),
        description: product.description,
        brand: { "@type": "Brand", name: product.brand || "STEPX" },
        sku: product.sku || product.slug,
        category: product.category,
        offers: {
          "@type": "Offer",
          url: `${baseUrl()}/products/${product.slug}`,
          priceCurrency: "INR",
          price: product.discountPrice > 0 ? product.discountPrice : product.price,
          availability:
            product.stock > 0
              ? "https://schema.org/InStock"
              : "https://schema.org/OutOfStock",
          itemCondition: "https://schema.org/NewCondition",
          seller: { "@type": "Organization", name: "STEPX" },
        },
        ...(product.reviewCount > 0
          ? {
              aggregateRating: {
                "@type": "AggregateRating",
                ratingValue: product.rating,
                reviewCount: product.reviewCount,
              },
            }
          : {}),
      }
    : null;

  return (
    <main className="min-h-screen bg-white dark:bg-black">
      <Navbar />

      {jsonLd && (
        <script
          type="application/ld+json"
          // Product data comes from our own database, not user input.
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      )}

      <div className="pt-24 pb-20">
        <div className="container-custom">
          <ProductDetail slug={id} initialProduct={product} />
        </div>
      </div>

      <Footer />
    </main>
  );
}
