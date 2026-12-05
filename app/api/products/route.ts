import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db/connection";
import Product from "@/lib/db/models/Product";

const SORTS: Record<string, Record<string, 1 | -1>> = {
  "-createdAt": { createdAt: -1 },
  createdAt: { createdAt: 1 },
  "-bestSeller": { bestSeller: -1, createdAt: -1 },
  "-rating": { rating: -1, reviewCount: -1 },
  price: { price: 1 },
  "-price": { price: -1 },
  "-discountPrice": { discountPrice: -1 },
};

export async function GET(request: NextRequest) {
  try {
    await connectDB();

    const { searchParams } = new URL(request.url);
    const page = Math.max(1, parseInt(searchParams.get("page") || "1"));
    const limit = Math.min(
      60,
      Math.max(1, parseInt(searchParams.get("limit") || "12"))
    );
    const sortParam = searchParams.get("sort") || "-createdAt";
    const sort = SORTS[sortParam] || SORTS["-createdAt"];
    const search = searchParams.get("search") || "";
    const minPrice = searchParams.get("minPrice");
    const maxPrice = searchParams.get("maxPrice");
    const category = searchParams.get("category");
    const size = searchParams.get("size");
    const color = searchParams.get("color");
    const brand = searchParams.get("brand");
    const featured = searchParams.get("featured");
    const sortMode = searchParams.get("sortMode");

    const query: Record<string, unknown> = { gender: "men" };

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: "i" } },
        { description: { $regex: search, $options: "i" } },
        { brand: { $regex: search, $options: "i" } },
      ];
    }

    if (minPrice || maxPrice) {
      const priceFilter: Record<string, number> = {};
      if (minPrice) priceFilter.$gte = parseInt(minPrice);
      if (maxPrice) priceFilter.$lte = parseInt(maxPrice);
      query.price = priceFilter;
    }

    if (category && category !== "all") query.category = category;
    if (brand && brand !== "all") query.brand = brand;
    if (color && color !== "all") query.colors = color;

    // Only show products that actually have this size in stock.
    if (size && size !== "all") {
      query.sizeStock = { $elemMatch: { size, stock: { $gt: 0 } } };
    }

    if (featured === "true") query.featured = true;
    if (sortMode === "sale") {
      query.discountPrice = { $gt: 0 };
    }

    const skip = (page - 1) * limit;
    const total = await Product.countDocuments(query);
    const products = await Product.find(query)
      .sort(sort)
      .skip(skip)
      .limit(limit);

    return NextResponse.json(
      {
        success: true,
        data: products,
        pagination: {
          total,
          page,
          limit,
          pages: Math.max(1, Math.ceil(total / limit)),
        },
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Error fetching products:", error);
    return NextResponse.json(
      { success: false, message: "Failed to fetch products" },
      { status: 500 }
    );
  }
}
