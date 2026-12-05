export interface SizeStock {
  size: string;
  stock: number;
}

export interface Product {
  _id: string;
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
  sizeStock: SizeStock[];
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
  createdAt: string;
  updatedAt: string;
}

export interface CartItem {
  productId: string;
  product: Product;
  quantity: number;
  size: string;
  color: string;
}

export interface User {
  _id: string;
  name: string;
  email: string;
  role: "user" | "admin";
  emailVerified?: boolean;
  wishlist: string[];
  addresses: Address[];
  createdAt: string;
  updatedAt: string;
}

export interface Address {
  name?: string;
  phone?: string;
  street: string;
  city: string;
  state: string;
  pincode: string;
  country: string;
  isDefault: boolean;
}

export type OrderStatus =
  | "pending"
  | "confirmed"
  | "shipped"
  | "delivered"
  | "cancelled";

export interface Order {
  _id: string;
  user: string;
  invoiceNumber: string;
  products: OrderProduct[];
  subtotal: number;
  discount: number;
  couponCode: string;
  shippingCost: number;
  tax: number;
  totalAmount: number;
  statusHistory: Array<{ status: string; changedAt: string; note?: string }>;
  shippingAddress: Address & { name: string; phone: string };
  orderStatus: OrderStatus;
  paymentMethod: "COD";
  orderNotes: string;
  tracking?: { courier: string; number: string };
  returnRequest?: {
    status: "none" | "requested" | "approved" | "rejected" | "completed";
    type: "return" | "exchange" | "";
    reason: string;
    comment: string;
    requestedAt?: string;
    resolvedAt?: string;
    adminNote: string;
  };
  createdAt: string;
  updatedAt: string;
}

export interface OrderProduct {
  product: string;
  name: string;
  image: string;
  size: string;
  color: string;
  quantity: number;
  price: number;
}

export interface Review {
  _id: string;
  product: string;
  user: string;
  rating: number;
  title: string;
  comment: string;
  verified: boolean;
  helpful: number;
  createdAt: string;
  updatedAt: string;
}

export interface Coupon {
  _id: string;
  code: string;
  description: string;
  discount: number;
  discountType: "percentage" | "fixed";
  minAmount: number;
  maxUses: number;
  usedCount: number;
  active: boolean;
  expiryDate: string;
}

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data?: T;
  error?: string;
}

export interface AuthResponse {
  success: boolean;
  message: string;
  token?: string;
  user?: User;
}
