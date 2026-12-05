import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/lib/db/connection";
import Product from "@/lib/db/models/Product";
import Review from "@/lib/db/models/Review";
import User from "@/lib/db/models/User";
import { getAuth } from "@/lib/auth/guard";
import { z } from "zod";

const reviewSchema = z.object({
  rating: z.number().int().min(1).max(5),
  title: z.string().min(3).max(120),
  comment: z.string().min(5).max(1000),
});

async function resolveProduct(id: string) {
  if (mongoose.Types.ObjectId.isValid(id)) {
    return Product.findById(id);
  }
  return Product.findOne({ slug: id });
}

async function refreshProductRating(productId: mongoose.Types.ObjectId | string) {
  const stats = await Review.aggregate([
    { $match: { product: new mongoose.Types.ObjectId(String(productId)) } },
    {
      $group: {
        _id: null,
        average: { $avg: "$rating" },
        count: { $sum: 1 },
      },
    },
  ]);

  const average = stats[0]?.average || 0;
  const count = stats[0]?.count || 0;

  await Product.findByIdAndUpdate(productId, {
    rating: Math.round(average * 10) / 10,
    reviewCount: count,
  });
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await connectDB();

    const { id } = await params;
    const product = await resolveProduct(id);

    if (!product) {
      return NextResponse.json(
        { success: false, message: "Product not found" },
        { status: 404 }
      );
    }

    const reviews = await Review.find({ product: product._id })
      .populate("user", "name")
      .sort("-createdAt");

    return NextResponse.json({ success: true, data: reviews }, { status: 200 });
  } catch (error) {
    console.error("Error fetching reviews:", error);
    return NextResponse.json(
      { success: false, message: "Failed to fetch reviews" },
      { status: 500 }
    );
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await connectDB();

    const auth = getAuth(request);
    if (!auth) {
      return NextResponse.json(
        { success: false, message: "Please log in to write a review" },
        { status: 401 }
      );
    }

    const { id } = await params;
    const product = await resolveProduct(id);

    if (!product) {
      return NextResponse.json(
        { success: false, message: "Product not found" },
        { status: 404 }
      );
    }

    const body = reviewSchema.parse(await request.json());

    // One review per customer per product; posting again updates the old one.
    const review = await Review.findOneAndUpdate(
      { product: product._id, user: auth.userId },
      { ...body, verified: true },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    ).populate("user", "name");

    await refreshProductRating(product._id);

    return NextResponse.json(
      { success: true, message: "Review saved", data: review },
      { status: 201 }
    );
  } catch (error) {
    console.error("Error saving review:", error);
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, message: "Please fill in a rating, title and comment" },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { success: false, message: "Failed to save review" },
      { status: 500 }
    );
  }
}
