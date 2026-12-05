import mongoose, { Schema, Document } from "mongoose";

export interface IProduct extends Document {
  name: string;
  slug: string;
  description: string;
  brand: string;
  gender: "men";
  price: number;
  discountPrice: number;
  images: string[];
  sizes: string[];
  colors: string[];
  sizeStock: Array<{ size: string; stock: number }>;
  stock: number;
  material: string;
  closure: string;
  occasion: string;
  sku: string;
  weight: number;
  featured: boolean;
  bestSeller: boolean;
  category: string;
  rating: number;
  reviewCount: number;
  createdAt: Date;
  updatedAt: Date;
}

const sizeStockSchema = new Schema(
  {
    size: { type: String, required: true, trim: true },
    stock: { type: Number, required: true, default: 0, min: 0 },
  },
  { _id: false }
);

const productSchema = new Schema<IProduct>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
    },
    description: {
      type: String,
      required: true,
    },
    brand: {
      type: String,
      default: "STEPX",
      trim: true,
    },
    // The store sells men's footwear only.
    gender: {
      type: String,
      enum: ["men"],
      default: "men",
    },
    price: {
      type: Number,
      required: true,
    },
    discountPrice: {
      type: Number,
      default: 0,
    },
    images: [
      {
        type: String,
        required: true,
      },
    ],
    sizes: [
      {
        type: String,
      },
    ],
    colors: [
      {
        type: String,
      },
    ],
    // Stock is tracked per size so one sold-out size does not block the rest.
    sizeStock: [sizeStockSchema],
    stock: {
      type: Number,
      required: true,
      default: 0,
    },
    material: {
      type: String,
      default: "",
      trim: true,
    },
    closure: {
      type: String,
      default: "",
      trim: true,
    },
    occasion: {
      type: String,
      default: "",
      trim: true,
    },
    sku: {
      type: String,
      default: "",
      trim: true,
    },
    weight: {
      type: Number,
      default: 0,
    },
    featured: {
      type: Boolean,
      default: false,
    },
    bestSeller: {
      type: Boolean,
      default: false,
    },
    category: {
      type: String,
      required: true,
    },
    rating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },
    reviewCount: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

// `sizes` and `stock` are always derived from `sizeStock` so the storefront,
// the cart and the admin panel can never disagree about availability.
productSchema.pre("save", function (next) {
  if (Array.isArray(this.sizeStock) && this.sizeStock.length > 0) {
    this.sizes = this.sizeStock.map((entry) => entry.size);
    this.stock = this.sizeStock.reduce(
      (sum, entry) => sum + (entry.stock || 0),
      0
    );
  }
  next();
});

productSchema.pre("findOneAndUpdate", function (next) {
  const update = this.getUpdate() as Record<string, any> | null;
  const direct = update?.sizeStock ?? update?.$set?.sizeStock;

  if (Array.isArray(direct) && direct.length > 0) {
    const sizes = direct.map((entry: { size: string }) => entry.size);
    const stock = direct.reduce(
      (sum: number, entry: { stock: number }) => sum + (entry.stock || 0),
      0
    );

    if (update?.$set) {
      update.$set.sizes = sizes;
      update.$set.stock = stock;
    } else if (update) {
      update.sizes = sizes;
      update.stock = stock;
    }
  }

  next();
});

productSchema.index({ category: 1, brand: 1, price: 1 });
productSchema.index({ "sizeStock.size": 1 });

export default mongoose.models.Product ||
  mongoose.model<IProduct>("Product", productSchema);
