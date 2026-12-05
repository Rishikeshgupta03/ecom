import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Men's Shoes - Casual, Formal & Sneakers",
  description:
    "Browse all STEPX men's shoes. Filter by size, colour, brand and price. Free shipping above ₹500, 7-day size exchange and cash on delivery.",
  alternates: { canonical: "/products" },
  openGraph: {
    title: "Men's Shoes - STEPX",
    description:
      "Casual, formal and outdoor shoes for men. Filter by size and find your fit.",
    url: "/products",
  },
};

export default function ProductsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
