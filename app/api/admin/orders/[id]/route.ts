import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/lib/db/connection";
import Order from "@/lib/db/models/Order";
import Product from "@/lib/db/models/Product";
import User from "@/lib/db/models/User";
import { isAdminRequest } from "@/lib/auth/guard";
import {
  sendOrderStatusEmail,
  sendReturnUpdateEmail,
} from "@/lib/email/orderEmails";
import { z } from "zod";

const updateOrderSchema = z.object({
  orderStatus: z
    .enum(["pending", "confirmed", "shipped", "delivered", "cancelled"])
    .optional(),
  tracking: z
    .object({
      courier: z.string().max(60).optional(),
      number: z.string().max(60).optional(),
    })
    .optional(),
  returnDecision: z
    .object({
      status: z.enum(["approved", "rejected", "completed"]),
      adminNote: z.string().max(500).optional(),
    })
    .optional(),
});

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await connectDB();

    if (!isAdminRequest(request)) {
      return NextResponse.json(
        { success: false, message: "Admin access required" },
        { status: 403 }
      );
    }

    const { id } = await params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { success: false, message: "Invalid order ID" },
        { status: 400 }
      );
    }

    const body = updateOrderSchema.parse(await request.json());

    const order = await Order.findById(id);

    if (!order) {
      return NextResponse.json(
        { success: false, message: "Order not found" },
        { status: 404 }
      );
    }

    const customer = await User.findById(order.user).select("name email");
    const customerInfo = customer
      ? { name: customer.name, email: customer.email }
      : {};

    let statusChanged = false;

    if (body.orderStatus && body.orderStatus !== order.orderStatus) {
      const wasCancelled = order.orderStatus === "cancelled";
      const nowCancelled = body.orderStatus === "cancelled";

      order.orderStatus = body.orderStatus;
      order.statusHistory.push({
        status: body.orderStatus,
        changedAt: new Date(),
      });
      statusChanged = true;

      // Cancelling releases the stock, size by size; un-cancelling takes it back.
      if (!wasCancelled && nowCancelled) {
        await Product.bulkWrite(
          order.products.map((item: { product: mongoose.Types.ObjectId; size?: string; quantity: number }) =>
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
      } else if (wasCancelled && !nowCancelled) {
        await Product.bulkWrite(
          order.products.map((item: { product: mongoose.Types.ObjectId; size?: string; quantity: number }) =>
            item.size
              ? {
                  updateOne: {
                    filter: {
                      _id: item.product,
                      sizeStock: {
                        $elemMatch: {
                          size: item.size,
                          stock: { $gte: item.quantity },
                        },
                      },
                    },
                    update: {
                      $inc: {
                        stock: -item.quantity,
                        "sizeStock.$[el].stock": -item.quantity,
                      },
                    },
                    arrayFilters: [{ "el.size": item.size }],
                  },
                }
              : {
                  updateOne: {
                    filter: { _id: item.product, stock: { $gte: item.quantity } },
                    update: { $inc: { stock: -item.quantity } },
                  },
                }
          )
        );
      }
    }

    if (body.tracking) {
      order.tracking = {
        courier: body.tracking.courier ?? order.tracking?.courier ?? "",
        number: body.tracking.number ?? order.tracking?.number ?? "",
      };
    }

    if (body.returnDecision) {
      order.returnRequest = {
        status: body.returnDecision.status,
        type: order.returnRequest?.type || "return",
        reason: order.returnRequest?.reason || "",
        comment: order.returnRequest?.comment || "",
        requestedAt: order.returnRequest?.requestedAt,
        resolvedAt: new Date(),
        adminNote: body.returnDecision.adminNote || "",
      };
    }

    await order.save();

    if (statusChanged) {
      void sendOrderStatusEmail(
        order.toObject(),
        customerInfo,
        order.orderStatus
      );
    }

    if (body.returnDecision) {
      void sendReturnUpdateEmail(
        order.toObject(),
        customerInfo,
        body.returnDecision.status,
        body.returnDecision.adminNote
      );
    }

    return NextResponse.json(
      { success: true, message: "Order updated", data: order },
      { status: 200 }
    );
  } catch (error) {
    console.error("Error updating order:", error);
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, message: "Invalid order update" },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { success: false, message: "Failed to update order" },
      { status: 500 }
    );
  }
}
