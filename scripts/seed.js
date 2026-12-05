/* eslint-disable no-console */
/**
 * Seed script for STEPX.
 *
 * Usage:
 *   1. Copy .env.example to .env and set MONGODB_URI
 *   2. npm run seed
 *
 * Safe to run more than once: products are upserted by slug and users by email.
 */

const fs = require("fs");
const path = require("path");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

// Next.js loads .env automatically, plain node does not.
function loadEnv() {
  const envPath = path.join(__dirname, "..", ".env");
  if (!fs.existsSync(envPath)) return;

  const content = fs.readFileSync(envPath, "utf8");
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;

    const separator = trimmed.indexOf("=");
    if (separator === -1) continue;

    const key = trimmed.slice(0, separator).trim();
    let value = trimmed.slice(separator + 1).trim();

    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }

    if (!(key in process.env)) process.env[key] = value;
  }
}

loadEnv();

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true },
    description: { type: String, required: true },
    price: { type: Number, required: true },
    discountPrice: { type: Number, default: 0 },
    images: [{ type: String, required: true }],
    brand: { type: String, default: "STEPX" },
    gender: { type: String, enum: ["men"], default: "men" },
    sizes: [{ type: String }],
    colors: [{ type: String }],
    sizeStock: [
      {
        size: { type: String, required: true },
        stock: { type: Number, required: true, default: 0 },
      },
    ],
    material: { type: String, default: "" },
    closure: { type: String, default: "" },
    occasion: { type: String, default: "" },
    sku: { type: String, default: "" },
    weight: { type: Number, default: 0 },
    stock: { type: Number, required: true, default: 0 },
    featured: { type: Boolean, default: false },
    bestSeller: { type: Boolean, default: false },
    category: { type: String, required: true },
    rating: { type: Number, default: 0, min: 0, max: 5 },
    reviewCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, minlength: 6 },
    role: { type: String, enum: ["user", "admin"], default: "user" },
    emailVerified: { type: Boolean, default: false },
    emailVerificationToken: String,
    emailVerificationExpires: Date,
    resetPasswordToken: String,
    resetPasswordExpires: Date,
    wishlist: [{ type: mongoose.Schema.Types.ObjectId, ref: "Product" }],
    addresses: [
      {
        street: String,
        city: String,
        state: String,
        pincode: String,
        country: String,
        isDefault: Boolean,
      },
    ],
  },
  { timestamps: true }
);

const couponSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    description: { type: String, required: true },
    discount: { type: Number, required: true },
    discountType: { type: String, enum: ["percentage", "fixed"], default: "percentage" },
    minAmount: { type: Number, default: 0 },
    maxUses: { type: Number, default: null },
    usedCount: { type: Number, default: 0 },
    active: { type: Boolean, default: true },
    expiryDate: { type: Date, required: true },
  },
  { timestamps: true }
);

const Product = mongoose.models.Product || mongoose.model("Product", productSchema);
const User = mongoose.models.User || mongoose.model("User", userSchema);
const Coupon = mongoose.models.Coupon || mongoose.model("Coupon", couponSchema);

const SIZES = ["6", "7", "8", "9", "10", "11"];

const products = [
  {
    name: "STEPX Urban Runner",
    slug: "stepx-urban-runner",
    description:
      "A lightweight everyday sneaker with a breathable knit upper and cushioned midsole. Built for long city days.",
    price: 2999,
    discountPrice: 2499,
    images: ["/images/shoe-1.jpg"],
    sizes: SIZES,
    colors: ["Black", "Grey"],
    stock: 24,
    featured: true,
    bestSeller: true,
    category: "casual",
    rating: 4.8,
    reviewCount: 124,
  },
  {
    name: "STEPX Street Elite",
    slug: "stepx-street-elite",
    description:
      "Premium leather casual shoe with a stitched toe cap and foam insole. Smart enough for the office, soft enough for the weekend.",
    price: 3499,
    discountPrice: 2999,
    images: ["/images/shoe-2.jpg"],
    sizes: SIZES,
    colors: ["Black", "Brown"],
    stock: 18,
    featured: true,
    bestSeller: true,
    category: "casual",
    rating: 4.9,
    reviewCount: 210,
  },
  {
    name: "STEPX Motion X",
    slug: "stepx-motion-x",
    description:
      "Knit slip-on with a memory foam footbed and flexible rubber outsole. The lightest shoe in the STEPX range.",
    price: 3999,
    discountPrice: 3499,
    images: ["/images/shoe-3.jpg"],
    sizes: SIZES,
    colors: ["Black", "Navy"],
    stock: 12,
    featured: true,
    bestSeller: true,
    category: "sneakers",
    rating: 4.7,
    reviewCount: 90,
  },
  {
    name: "STEPX Black Edition",
    slug: "stepx-black-edition",
    description:
      "Limited all-black edition with a matte finish, metal eyelets and a reinforced heel counter. Our flagship silhouette.",
    price: 4499,
    discountPrice: 3999,
    images: ["/images/shoe-4.jpg"],
    sizes: SIZES,
    colors: ["Black"],
    stock: 8,
    featured: true,
    bestSeller: true,
    category: "sneakers",
    rating: 5,
    reviewCount: 300,
  },
  {
    name: "STEPX Daily Canvas",
    slug: "stepx-daily-canvas",
    description:
      "Classic canvas low-top with a vulcanised sole. Simple, durable and easy to pair with denim.",
    price: 1999,
    discountPrice: 1699,
    images: ["/images/shoe-1.jpg"],
    sizes: SIZES,
    colors: ["White", "Black"],
    stock: 32,
    featured: false,
    bestSeller: true,
    category: "casual",
    rating: 4.5,
    reviewCount: 68,
  },
  {
    name: "STEPX Office Leather",
    slug: "stepx-office-leather",
    description:
      "Formal leather derby with a cushioned collar and anti-slip outsole. Designed for 9-to-9 comfort.",
    price: 3999,
    discountPrice: 0,
    images: ["/images/shoe-2.jpg"],
    sizes: SIZES,
    colors: ["Black", "Tan"],
    stock: 15,
    featured: false,
    bestSeller: false,
    category: "formal",
    rating: 4.6,
    reviewCount: 41,
  },
  {
    name: "STEPX Trail Grip",
    slug: "stepx-trail-grip",
    description:
      "Rugged outsole with deep lugs and a water-resistant upper. Made for monsoon streets and weekend trails.",
    price: 4599,
    discountPrice: 3899,
    images: ["/images/shoe-3.jpg"],
    sizes: SIZES,
    colors: ["Olive", "Black"],
    stock: 10,
    featured: false,
    bestSeller: false,
    category: "outdoor",
    rating: 4.4,
    reviewCount: 33,
  },
  {
    name: "STEPX Cloud Slip",
    slug: "stepx-cloud-slip",
    description:
      "Slip-on with an elastic gusset and a memory foam sole. Zero laces, all day comfort.",
    price: 2499,
    discountPrice: 1999,
    images: ["/images/shoe-4.jpg"],
    sizes: SIZES,
    colors: ["Grey", "Black"],
    stock: 20,
    featured: false,
    bestSeller: true,
    category: "casual",
    rating: 4.3,
    reviewCount: 57,
  },
];

const users = [
  {
    name: "STEPX Admin",
    email: "admin@stepx.com",
    password: "Admin@123",
    role: "admin",
  },
  {
    name: "Rishikesh Gupta",
    email: "customer@stepx.com",
    password: "Customer@123",
    role: "user",
  },
];

const coupons = [
  {
    code: "STEPX10",
    description: "10% off orders above ₹1000",
    discount: 10,
    discountType: "percentage",
    minAmount: 1000,
    maxUses: 500,
    active: true,
  },
  {
    code: "FLAT200",
    description: "Flat ₹200 off orders above ₹1999",
    discount: 200,
    discountType: "fixed",
    minAmount: 1999,
    maxUses: 500,
    active: true,
  },
];

// Give every seeded shoe real per-size stock so the storefront, cart and
// checkout behave like a live store instead of one flat stock number.
const catalog = products.map((product, index) => {
  const base = [5, 6, 6, 5, 3, 2];
  const sizeStock = SIZES.map((size, position) => ({
    size,
    stock: Math.max(0, base[position] - (index % 3)),
  }));

  return {
    ...product,
    brand: "STEPX",
    gender: "men",
    sizes: SIZES,
    sizeStock,
    stock: sizeStock.reduce((sum, entry) => sum + entry.stock, 0),
    material: product.category === "formal" ? "Leather" : "Mesh / Synthetic",
    closure: product.name.includes("Slip") ? "Slip-on" : "Lace-up",
    occasion:
      product.category === "formal"
        ? "Formal"
        : product.category === "outdoor"
        ? "Outdoor"
        : "Casual",
    sku: `SX-${product.slug.replace(/[^a-z0-9]/gi, "").slice(-8).toUpperCase()}`,
    weight: 600 + index * 25,
  };
});

async function seed() {
  const uri = process.env.MONGODB_URI;

  if (!uri) {
    console.error(
      "\n✗ MONGODB_URI is not set.\n  Copy .env.example to .env and add your connection string, then run npm run seed again.\n"
    );
    process.exit(1);
  }

  console.log("Connecting to MongoDB...");
  await mongoose.connect(uri, { bufferCommands: false });
  console.log("Connected.\n");

  let productCount = 0;
  for (const product of catalog) {
    await Product.updateOne(
      { slug: product.slug },
      { $set: product },
      { upsert: true }
    );
    productCount += 1;
  }
  console.log(`✓ ${productCount} products seeded`);

  const expiryDate = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000);

  for (const coupon of coupons) {
    await Coupon.updateOne(
      { code: coupon.code },
      {
        $set: { ...coupon, expiryDate },
        $setOnInsert: { usedCount: 0 },
      },
      { upsert: true }
    );
    console.log(`✓ coupon ready: ${coupon.code}`);
  }

  for (const user of users) {
    const existing = await User.findOne({ email: user.email });

    if (existing) {
      existing.name = user.name;
      existing.role = user.role;
      existing.password = await bcrypt.hash(user.password, 10);
      existing.emailVerified = true;
      await existing.save();
    } else {
      await User.create({
        name: user.name,
        email: user.email,
        password: await bcrypt.hash(user.password, 10),
        role: user.role,
        emailVerified: true,
      });
    }
    console.log(`✓ ${user.role} account ready: ${user.email} / ${user.password}`);
  }

  console.log("\nSeed complete.\n");
}

seed()
  .catch((error) => {
    console.error("\n✗ Seed failed:", error.message, "\n");

    if (error && error.code === 11000) {
      console.error(
        'Old database index detected. Run "npm run db:doctor" once, then seed again.\n'
      );
    }

    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.connection.close();
  });
