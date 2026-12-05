import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db/connection";
import Product from "@/lib/db/models/Product";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await connectDB();

    const [brands, colors, categories, priceRange, sizes] = await Promise.all([
      Product.distinct("brand", { gender: "men" }),
      Product.distinct("colors", { gender: "men" }),
      Product.distinct("category", { gender: "men" }),
      Product.aggregate([
        { $match: { gender: "men" } },
        {
          $group: {
            _id: null,
            min: { $min: "$price" },
            max: { $max: "$price" },
          },
        },
      ]),
      Product.distinct("sizes", { gender: "men" }),
    ]);

    const numericSizes = (sizes as string[])
      .filter((size) => size && !Number.isNaN(Number(size)))
      .sort((a, b) => Number(a) - Number(b));

    return NextResponse.json(
      {
        success: true,
        data: {
          brands: (brands as string[]).filter(Boolean).sort(),
          colors: (colors as string[]).filter(Boolean).sort(),
          categories: (categories as string[]).filter(Boolean).sort(),
          sizes: numericSizes,
          minPrice: priceRange[0]?.min ?? 0,
          maxPrice: priceRange[0]?.max ?? 0,
        },
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Error fetching filters:", error);
    return NextResponse.json(
      { success: false, message: "Failed to fetch filters" },
      { status: 500 }
    );
  }
}
