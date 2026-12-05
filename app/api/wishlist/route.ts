import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/lib/db/connection";
import User from "@/lib/db/models/User";
import { getAuth } from "@/lib/auth/guard";

export async function GET(request: NextRequest) {
  try {
    await connectDB();

    const auth = getAuth(request);
    if (!auth) {
      return NextResponse.json(
        { success: false, message: "Unauthorized" },
        { status: 401 }
      );
    }

    const user = await User.findById(auth.userId).populate("wishlist");

    return NextResponse.json(
      { success: true, data: user?.wishlist || [] },
      { status: 200 }
    );
  } catch (error) {
    console.error("Error fetching wishlist:", error);
    return NextResponse.json(
      { success: false, message: "Failed to fetch wishlist" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    await connectDB();

    const auth = getAuth(request);
    if (!auth) {
      return NextResponse.json(
        { success: false, message: "Please log in to save items" },
        { status: 401 }
      );
    }

    const { productId } = await request.json();

    if (!productId || !mongoose.Types.ObjectId.isValid(productId)) {
      return NextResponse.json(
        { success: false, message: "Invalid product" },
        { status: 400 }
      );
    }

    const user = await User.findByIdAndUpdate(
      auth.userId,
      { $addToSet: { wishlist: productId } },
      { new: true }
    );

    return NextResponse.json(
      {
        success: true,
        message: "Added to wishlist",
        data: user?.wishlist || [],
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Error adding to wishlist:", error);
    return NextResponse.json(
      { success: false, message: "Failed to update wishlist" },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    await connectDB();

    const auth = getAuth(request);
    if (!auth) {
      return NextResponse.json(
        { success: false, message: "Please log in to update your wishlist" },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const productId = searchParams.get("productId");

    if (!productId || !mongoose.Types.ObjectId.isValid(productId)) {
      return NextResponse.json(
        { success: false, message: "Invalid product" },
        { status: 400 }
      );
    }

    const user = await User.findByIdAndUpdate(
      auth.userId,
      { $pull: { wishlist: productId } },
      { new: true }
    );

    return NextResponse.json(
      {
        success: true,
        message: "Removed from wishlist",
        data: user?.wishlist || [],
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Error removing from wishlist:", error);
    return NextResponse.json(
      { success: false, message: "Failed to update wishlist" },
      { status: 500 }
    );
  }
}
