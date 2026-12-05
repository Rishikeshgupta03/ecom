import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db/connection";
import User from "@/lib/db/models/User";
import Order from "@/lib/db/models/Order";
import { isAdminRequest } from "@/lib/auth/guard";

export async function GET(request: NextRequest) {
  try {
    await connectDB();

    if (!isAdminRequest(request)) {
      return NextResponse.json(
        { success: false, message: "Admin access required" },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(request.url);
    const search = (searchParams.get("search") || "").trim();

    const query: Record<string, unknown> = { role: "user" };

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: "i" } },
        { email: { $regex: search, $options: "i" } },
      ];
    }

    const users = await User.find(query)
      .select("name email role createdAt wishlist")
      .sort("-createdAt");

    const orderStats = await Order.aggregate([
      {
        $group: {
          _id: "$user",
          orders: { $sum: 1 },
          spent: { $sum: "$totalAmount" },
          lastOrderAt: { $max: "$createdAt" },
        },
      },
    ]);

    const statsByUser = new Map(
      orderStats.map((stat) => [String(stat._id), stat])
    );

    const data = users.map((user) => {
      const stat = statsByUser.get(String(user._id));

      return {
        _id: user._id,
        name: user.name,
        email: user.email,
        createdAt: user.createdAt,
        wishlistCount: user.wishlist?.length || 0,
        orders: stat?.orders || 0,
        spent: stat?.spent || 0,
        lastOrderAt: stat?.lastOrderAt || null,
      };
    });

    return NextResponse.json({ success: true, data }, { status: 200 });
  } catch (error) {
    console.error("Error fetching customers:", error);
    return NextResponse.json(
      { success: false, message: "Failed to fetch customers" },
      { status: 500 }
    );
  }
}
