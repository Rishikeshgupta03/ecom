import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db/connection";
import Product from "@/lib/db/models/Product";
import { verifyToken, extractTokenFromHeader } from "@/lib/auth/token";
import { generateSlug } from "@/lib/utils/validators";
import mongoose from "mongoose";
import { z } from "zod";

const updateProductSchema = z.object({
  name: z.string().min(3).optional(),
  description: z.string().min(10).optional(),
  brand: z.string().optional(),
  price: z.number().min(0).optional(),
  discountPrice: z.number().optional(),
  images: z.array(z.string()).optional(),
  colors: z.array(z.string()).optional(),
  sizeStock: z
    .array(
      z.object({
        size: z.string().min(1),
        stock: z.number().int().min(0),
      })
    )
    .optional(),
  material: z.string().optional(),
  closure: z.string().optional(),
  occasion: z.string().optional(),
  sku: z.string().optional(),
  weight: z.number().min(0).optional(),
  featured: z.boolean().optional(),
  bestSeller: z.boolean().optional(),
  category: z.string().optional(),
});

function isAdmin(role: string): boolean {
  return role === "admin";
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await connectDB();

    const token = extractTokenFromHeader(
      request.headers.get("Authorization")
    );
    if (!token) {
      return NextResponse.json(
        { success: false, message: "Unauthorized" },
        { status: 401 }
      );
    }

    const decoded = verifyToken(token);
    if (!decoded || !isAdmin(decoded.role)) {
      return NextResponse.json(
        { success: false, message: "Admin access required" },
        { status: 403 }
      );
    }

    const { id } = await params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { success: false, message: "Invalid product ID" },
        { status: 400 }
      );
    }

    const body = await request.json();
    const validatedData = updateProductSchema.parse(body);

    const update: Record<string, unknown> = { ...validatedData };

    // Keep the URL in sync with the product name, but never steal another
    // product's slug.
    if (validatedData.name) {
      const slug = generateSlug(validatedData.name);
      const clash = await Product.findOne({ slug, _id: { $ne: id } });

      if (clash) {
        return NextResponse.json(
          {
            success: false,
            message: "Another product already uses this name",
          },
          { status: 400 }
        );
      }

      update.slug = slug;
    }

    const product = await Product.findByIdAndUpdate(id, update, {
      new: true,
    });

    if (!product) {
      return NextResponse.json(
        { success: false, message: "Product not found" },
        { status: 404 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        message: "Product updated successfully",
        data: product,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Product update error:", error);
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, message: "Validation error" },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { success: false, message: "Failed to update product" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await connectDB();

    const token = extractTokenFromHeader(
      request.headers.get("Authorization")
    );
    if (!token) {
      return NextResponse.json(
        { success: false, message: "Unauthorized" },
        { status: 401 }
      );
    }

    const decoded = verifyToken(token);
    if (!decoded || !isAdmin(decoded.role)) {
      return NextResponse.json(
        { success: false, message: "Admin access required" },
        { status: 403 }
      );
    }

    const { id } = await params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { success: false, message: "Invalid product ID" },
        { status: 400 }
      );
    }

    const product = await Product.findByIdAndDelete(id);

    if (!product) {
      return NextResponse.json(
        { success: false, message: "Product not found" },
        { status: 404 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        message: "Product deleted successfully",
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Product deletion error:", error);
    return NextResponse.json(
      { success: false, message: "Failed to delete product" },
      { status: 500 }
    );
  }
}
