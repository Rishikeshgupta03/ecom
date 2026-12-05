import mongoose, { Schema, Document } from "mongoose";

export type OrderStatus =
  | "pending"
  | "confirmed"
  | "shipped"
  | "delivered"
  | "cancelled";

export type ReturnStatus =
  | "none"
  | "requested"
  | "approved"
  | "rejected"
  | "completed";

export interface IOrder extends Document {
  user: mongoose.Types.ObjectId;
  invoiceNumber: string;
  products: Array<{
    product: mongoose.Types.ObjectId;
    name: string;
    image: string;
    size: string;
    color: string;
    quantity: number;
    price: number;
  }>;
  subtotal: number;
  discount: number;
  couponCode: string;
  shippingCost: number;
  tax: number;
  totalAmount: number;
  statusHistory: Array<{
    status: OrderStatus;
    changedAt: Date;
    note?: string;
  }>;
  shippingAddress: {
    name: string;
    phone: string;
    street: string;
    city: string;
    state: string;
    pincode: string;
    country: string;
  };
  orderStatus: OrderStatus;
  paymentMethod: "COD";
  orderNotes: string;
  tracking: {
    courier: string;
    number: string;
  };
  returnRequest: {
    status: ReturnStatus;
    type: "return" | "exchange" | "";
    reason: string;
    comment: string;
    requestedAt?: Date;
    resolvedAt?: Date;
    adminNote: string;
  };
  createdAt: Date;
  updatedAt: Date;
}

const orderItemSchema = new Schema(
  {
    product: {
      type: Schema.Types.ObjectId,
      ref: "Product",
      required: true,
    },
    // Snapshot of what was bought: size and colour must survive even if the
    // product is later edited or deleted.
    name: { type: String, default: "" },
    image: { type: String, default: "" },
    size: { type: String, default: "" },
    color: { type: String, default: "" },
    quantity: { type: Number, required: true },
    price: { type: Number, required: true },
  },
  { _id: false }
);

const orderSchema = new Schema<IOrder>(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    invoiceNumber: {
      type: String,
      default: "",
    },
    products: [orderItemSchema],
    subtotal: {
      type: Number,
      required: true,
      default: 0,
    },
    discount: {
      type: Number,
      default: 0,
    },
    couponCode: {
      type: String,
      default: "",
    },
    statusHistory: [
      {
        status: {
          type: String,
          enum: ["pending", "confirmed", "shipped", "delivered", "cancelled"],
        },
        changedAt: {
          type: Date,
          default: Date.now,
        },
        note: { type: String, default: "" },
      },
    ],
    shippingCost: {
      type: Number,
      required: true,
      default: 0,
    },
    tax: {
      type: Number,
      required: true,
      default: 0,
    },
    totalAmount: {
      type: Number,
      required: true,
    },
    shippingAddress: {
      name: String,
      phone: String,
      street: String,
      city: String,
      state: String,
      pincode: String,
      country: String,
    },
    orderStatus: {
      type: String,
      enum: ["pending", "confirmed", "shipped", "delivered", "cancelled"],
      default: "pending",
    },
    paymentMethod: {
      type: String,
      default: "COD",
    },
    orderNotes: {
      type: String,
      default: "",
    },
    tracking: {
      courier: { type: String, default: "" },
      number: { type: String, default: "" },
    },
    returnRequest: {
      status: {
        type: String,
        enum: ["none", "requested", "approved", "rejected", "completed"],
        default: "none",
      },
      type: {
        type: String,
        enum: ["return", "exchange", ""],
        default: "",
      },
      reason: { type: String, default: "" },
      comment: { type: String, default: "" },
      requestedAt: Date,
      resolvedAt: Date,
      adminNote: { type: String, default: "" },
    },
  },
  { timestamps: true }
);

orderSchema.index({ user: 1, createdAt: -1 });
orderSchema.index({ orderStatus: 1 });

export default mongoose.models.Order ||
  mongoose.model<IOrder>("Order", orderSchema);
