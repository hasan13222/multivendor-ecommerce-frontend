// Shapes of the records the backend returns (see the server's prisma/schema.prisma).
// Relations are optional because each endpoint includes different ones.
import type { TProduct } from "./productType";

export type TRole = "Admin" | "Customer" | "Vendor";
export type TOrderStatus = "Processing" | "Delivered" | "Cancelled";

export type TUser = {
  id: string;
  name: string;
  email: string;
  role: TRole;
  status: "Active" | "Blocked";
  isDeleted: boolean;
};

export type TShop = {
  id: string;
  userId: string;
  name: string;
  logo?: string | null;
  description?: string | null;
  status: "Black" | "White";
  user?: TUser;
  Product?: TProduct[];
  followedShop?: { userId: string; shopId: string }[];
  _count?: { Product: number };
};

export type TCoupon = {
  id: string;
  name: string;
  code: string;
  discount: number;
  status: "Active" | "Invalid";
};

export type TReview = {
  id: string;
  orderId?: string | null;
  userId: string;
  productId: string;
  rating: number;
  description: string;
  createdAt: string;
  user?: TUser;
  product?: TProduct;
};

export type TOrder = {
  id: string;
  userId: string;
  productId: string;
  qty: number;
  status: TOrderStatus;
  createdAt: string;
  user?: TUser;
  product?: TProduct;
  Review?: TReview | null;
};

export type TTransaction = {
  id: string;
  userId: string;
  shopId: string;
  amount: number;
  createdAt: string;
  user?: TUser;
  shop?: TShop;
};

/** One order as a row in the order tables (see utils/orderRows.ts). */
export type TOrderRow = {
  id: string;
  name: string;
  code?: string | null;
  price: number;
  qty: number;
  status: TOrderStatus;
  date: string;
  productId: string;
};
