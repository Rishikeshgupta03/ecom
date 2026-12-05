import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db/connection";
import Order from "@/lib/db/models/Order";
import Product from "@/lib/db/models/Product";
import Coupon from "@/lib/db/models/Coupon";
import User from "@/lib/db/models/User";
import { verifyToken, extractTokenFromHeader } from "@/lib/auth/token";
import { calculateOrderTotals } from "@/lib/utils/pricing";
import { validateCoupon } from "@/lib/utils/coupon";
import { sendOrderConfirmationEmail } from "@/lib/email/orderEmails";
import { z } from "zod";

const createOrderSchema = z.object({
  products: z
    .array(
      z.object({
        product: z.string(),
        quantity: z.number().int().min(1),
        size: z.string().optional().default(""),
        color: z.string().optional().default(""),
      })
    )
    .min(1),
  shippingAddress: z.object({
    name: z.string().min(2),
    phone: z.string().regex(/^\d{10}$/),
    street: z.string().min(3),
    city: z.string().min(2),
    state: z.string().min(2),
    pincode: z.string().regex(/^\d{6}$/),
    country: z.string().default("India"),
  }),
  orderNotes: z.string().optional(),
  couponCode: z.string().optional(),
  saveAddress: z.boolean().optional(),
});

function lineKey(item: { product: string; size?: string; color?: string }) {
  return `${item.product}__${item.size || ""}__${item.color || ""}`;
}

function invoiceNumberFor(orderId: string, createdAt: Date) {
  const stamp = `${createdAt.getFullYear()}${String(
    createdAt.getMonth() + 1
  ).padStart(2, "0")}`;
  return `SX-${stamp}-${String(orderId).slice(-6).toUpperCase()}`;
}

export async function POST(request: NextRequest) {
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
    if (!decoded) {
      return NextResponse.json(
        { success: false, message: "Invalid token" },
        { status: 401 }
      );
    }

    const body = await request.json();
    const validatedData = createOrderSchema.parse(body);

    // Merge duplicate lines (same product, size and colour) so stock is only
    // checked once per variant.
    const quantityByLine = new Map<
      string,
      { product: string; size: string; color: string; quantity: number }
    >();

    for (const item of validatedData.products) {
      const key = lineKey(item);
      const existing = quantityByLine.get(key);

      if (existing) {
        existing.quantity += item.quantity;
      } else {
        quantityByLine.set(key, {
          product: item.product,
          size: item.size || "",
          color: item.color || "",
          quantity: item.quantity,
        });
      }
    }

    const lines = Array.from(quantityByLine.values());
    const productIds = Array.from(new Set(lines.map((line) => line.product)));
    const productsInDb = await Product.find({ _id: { $in: productIds } });

    if (productsInDb.length !== productIds.length) {
      return NextResponse.json(
        {
          success: false,
          message: "Some items in your cart are no longer available",
        },
        { status: 400 }
      );
    }

    const productById = new Map(
      productsInDb.map((product) => [String(product._id), product])
    );

    // Prices, sizes and stock always come from the database, never the client.
    const orderProducts = [];
    let subtotal = 0;

    for (const line of lines) {
      const product = productById.get(line.product);
      if (!product) continue;

      const price =
        product.discountPrice && product.discountPrice > 0
          ? product.discountPrice
          : product.price;

      const hasSizeStock =
        Array.isArray(product.sizeStock) && product.sizeStock.length > 0;

      if (hasSizeStock) {
        if (!line.size) {
          return NextResponse.json(
            {
              success: false,
              message: `Please select a size for ${product.name}`,
            },
            { status: 400 }
          );
        }

        const sizeEntry = product.sizeStock.find(
          (entry: { size: string; stock: number }) => entry.size === line.size
        );

        if (!sizeEntry) {
          return NextResponse.json(
            {
              success: false,
              message: `Size ${line.size} is not available for ${product.name}`,
            },
            { status: 400 }
          );
        }

        if (sizeEntry.stock < line.quantity) {
          return NextResponse.json(
            {
              success: false,
              message:
                sizeEntry.stock === 0
                  ? `Size ${line.size} of ${product.name} is sold out`
                  : `Only ${sizeEntry.stock} left of ${product.name} in size ${line.size}`,
            },
            { status: 400 }
          );
        }
      } else if (product.stock < line.quantity) {
        return NextResponse.json(
          {
            success: false,
            message: `Only ${product.stock} left of ${product.name}`,
          },
          { status: 400 }
        );
      }

      if (
        line.color &&
        Array.isArray(product.colors) &&
        product.colors.length > 0 &&
        !product.colors.includes(line.color)
      ) {
        return NextResponse.json(
          {
            success: false,
            message: `Colour ${line.color} is not available for ${product.name}`,
          },
          { status: 400 }
        );
      }

      orderProducts.push({
        product: product._id,
        name: product.name,
        image: product.images?.[0] || "",
        size: line.size,
        color: line.color,
        quantity: line.quantity,
        price,
      });
      subtotal += price * line.quantity;
    }

    // Coupons are re-checked on the server; the client can only send a code.
    let discount = 0;
    let couponCode = "";

    if (validatedData.couponCode?.trim()) {
      const couponResult = await validateCoupon(
        validatedData.couponCode,
        subtotal
      );

      if (!couponResult.valid) {
        return NextResponse.json(
          { success: false, message: couponResult.message },
          { status: 400 }
        );
      }

      discount = couponResult.discount;
      couponCode = couponResult.coupon?.code || "";
    }

    const totals = calculateOrderTotals(subtotal, discount);

    const order = new Order({
      user: decoded.userId,
      products: orderProducts,
      subtotal: totals.subtotal,
      discount: totals.discount,
      couponCode,
      shippingCost: totals.shippingCost,
      tax: totals.tax,
      totalAmount: totals.total,
      shippingAddress: validatedData.shippingAddress,
      orderStatus: "pending",
      statusHistory: [{ status: "pending", changedAt: new Date() }],
      paymentMethod: "COD",
      orderNotes: validatedData.orderNotes || "",
    });

    order.invoiceNumber = invoiceNumberFor(String(order._id), new Date());
    await order.save();

    // Reserve the exact size that was bought. The $gte filter makes this safe
    // against two customers racing for the last pair.
    const stockResults = await Product.bulkWrite(
      orderProducts.map((item) =>
        item.size
          ? {
              updateOne: {
                filter: {
                  _id: item.product,
                  sizeStock: {
                    $elemMatch: { size: item.size, stock: { $gte: item.quantity } },
                  },
                },
                update: {
                  $inc: { stock: -item.quantity, "sizeStock.$[el].stock": -item.quantity },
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

    if (stockResults.modifiedCount !== orderProducts.length) {
      await Order.findByIdAndDelete(order._id);
      return NextResponse.json(
        {
          success: false,
          message:
            "An item in your cart just went out of stock. Please review your cart.",
        },
        { status: 409 }
      );
    }

    if (couponCode) {
      await Coupon.updateOne({ code: couponCode }, { $inc: { usedCount: 1 } });
    }

    // Keep the delivery address on the customer's profile for next time.
    if (validatedData.saveAddress !== false) {
      const address = validatedData.shippingAddress;
      const existing = await User.findById(decoded.userId);

      if (existing) {
        const alreadySaved = existing.addresses.some(
          (saved: { street?: string; pincode?: string }) =>
            saved.street === address.street && saved.pincode === address.pincode
        );

        if (!alreadySaved && existing.addresses.length < 6) {
          existing.addresses.push({
            name: address.name,
            phone: address.phone,
            street: address.street,
            city: address.city,
            state: address.state,
            pincode: address.pincode,
            country: address.country,
            isDefault: existing.addresses.length === 0,
          });
          await existing.save();
        }
      }
    }

    const customer = await User.findById(decoded.userId).select("name email");

    if (customer) {
      void sendOrderConfirmationEmail(order.toObject(), {
        name: customer.name,
        email: customer.email,
      });
    }

    return NextResponse.json(
      {
        success: true,
        message: "Order created successfully",
        data: order,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Order creation error:", error);
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        {
          success: false,
          message: "Please check your delivery details and try again",
        },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { success: false, message: "Failed to create order" },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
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
    if (!decoded) {
      return NextResponse.json(
        { success: false, message: "Invalid token" },
        { status: 401 }
      );
    }

    const orders = await Order.find({ user: decoded.userId })
      .populate("products.product")
      .sort("-createdAt");

    return NextResponse.json(
      {
        success: true,
        data: orders,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Error fetching orders:", error);
    return NextResponse.json(
      { success: false, message: "Failed to fetch orders" },
      { status: 500 }
    );
  }
}
