import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/lib/db/connection";
import Order from "@/lib/db/models/Order";
import Product from "@/lib/db/models/Product";
import User from "@/lib/db/models/User";
import { getAuth } from "@/lib/auth/guard";
import { z } from "zod";

/** Both the customer and an admin can look at an order. */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await connectDB();

    const auth = getAuth(request);
    if (!auth) {
      return NextResponse.json(
        { success: false, message: "Unauthorized" },
        { status: 401 }
      );
    }

    const { id } = await params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { success: false, message: "Invalid order ID" },
        { status: 400 }
      );
    }

    const order = await Order.findById(id)
      .populate("products.product", "name slug images price discountPrice")
      .populate("user", "name email");

    if (!order) {
      return NextResponse.json(
        { success: false, message: "Order not found" },
        { status: 404 }
      );
    }

    const ownerId =
      typeof order.user === "object" && order.user !== null
        ? String((order.user as { _id?: unknown })._id)
        : String(order.user);

    if (auth.role !== "admin" && ownerId !== auth.userId) {
      return NextResponse.json(
        { success: false, message: "You cannot view this order" },
        { status: 403 }
      );
    }

    return NextResponse.json({ success: true, data: order }, { status: 200 });
  } catch (error) {
    console.error("Error fetching order:", error);
    return NextResponse.json(
      { success: false, message: "Failed to fetch order" },
      { status: 500 }
    );
  }
}

const customerActionSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("cancel") }),
  z.object({
    action: z.literal("request-return"),
    type: z.enum(["return", "exchange"]),
    reason: z.string().min(3),
    comment: z.string().max(500).optional(),
  }),
]);

function restoreStock(order: {
  products: Array<{
    product: mongoose.Types.ObjectId;
    size?: string;
    quantity: number;
  }>;
}) {
  return Product.bulkWrite(
    order.products.map((item) =>
      item.size
        ? {
            updateOne: {
              filter: { _id: item.product },
              update: {
                $inc: {
                  stock: item.quantity,
                  "sizeStock.$[el].stock": item.quantity,
                },
              },
              arrayFilters: [{ "el.size": item.size }],
            },
          }
        : {
            updateOne: {
              filter: { _id: item.product },
              update: { $inc: { stock: item.quantity } },
            },
          }
    )
  );
}

/** Customers can cancel before shipping or request a return after delivery. */
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await connectDB();

    const auth = getAuth(request);
    if (!auth) {
      return NextResponse.json(
        { success: false, message: "Unauthorized" },
        { status: 401 }
      );
    }

    const { id } = await params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { success: false, message: "Invalid order ID" },
        { status: 400 }
      );
    }

    const body = customerActionSchema.parse(await request.json());
    const order = await Order.findById(id);

    if (!order) {
      return NextResponse.json(
        { success: false, message: "Order not found" },
        { status: 404 }
      );
    }

    if (String(order.user) !== auth.userId && auth.role !== "admin") {
      return NextResponse.json(
        { success: false, message: "You cannot modify this order" },
        { status: 403 }
      );
    }

    if (body.action === "cancel") {
      if (order.orderStatus === "cancelled") {
        return NextResponse.json(
          { success: false, message: "This order is already cancelled" },
          { status: 400 }
        );
      }

      if (
        order.orderStatus === "shipped" ||
        order.orderStatus === "delivered"
      ) {
        return NextResponse.json(
          {
            success: false,
            message: "Orders that have shipped cannot be cancelled. Request a return instead.",
          },
          { status: 400 }
        );
      }

      order.orderStatus = "cancelled";
      order.statusHistory.push({ status: "cancelled", changedAt: new Date() });
      await order.save();

      // Put the reserved stock back on the shelf, size by size.
      await restoreStock(order);

      return NextResponse.json(
        { success: true, message: "Order cancelled", data: order },
        { status: 200 }
      );
    }

    // Return / exchange request
    if (order.orderStatus !== "delivered") {
      return NextResponse.json(
        {
          success: false,
          message: "A return or exchange can be requested after delivery",
        },
        { status: 400 }
      );
    }

    if (order.returnRequest?.status === "requested") {
      return NextResponse.json(
        { success: false, message: "A request is already open for this order" },
        { status: 400 }
      );
    }

    if (
      order.returnRequest?.status === "approved" ||
      order.returnRequest?.status === "completed"
    ) {
      return NextResponse.json(
        { success: false, message: "This order already has a return in progress" },
        { status: 400 }
      );
    }

    const deliveredAt = order.statusHistory.find(
      (entry: { status: string }) => entry.status === "delivered"
    )?.changedAt;

    if (deliveredAt) {
      const days = (Date.now() - new Date(deliveredAt).getTime()) / 86400000;
      if (days > 7) {
        return NextResponse.json(
          {
            success: false,
            message: "The 7-day return window for this order has closed",
          },
          { status: 400 }
        );
      }
    }

    order.returnRequest = {
      status: "requested",
      type: body.type,
      reason: body.reason,
      comment: body.comment || "",
      requestedAt: new Date(),
      resolvedAt: undefined,
      adminNote: "",
    };
    await order.save();

    return NextResponse.json(
      {
        success: true,
        message:
          body.type === "exchange"
            ? "Exchange request sent. Our team will contact you."
            : "Return request sent. Our team will contact you.",
        data: order,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Error updating order:", error);
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, message: "Please select a reason" },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { success: false, message: "Failed to update order" },
      { status: 500 }
    );
  }
}
