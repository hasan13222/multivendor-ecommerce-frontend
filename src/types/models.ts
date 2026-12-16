// Shapes of the records the backend returns (see the server's prisma/schema.prisma).
// Relations are optional because each endpoint includes different ones.
import type { TProduct, TProductBase } from "./productType";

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
  /** Only counts are public: the API no longer lists who follows a shop. */
  _count?: { Product?: number; followedShop?: number };
};

export type TCoupon = {
  id: string;
  name: string;
  code: string;
  discount: number;
  status: "Active" | "Invalid";
};

export type TFollowedShop = { userId: string; shopId: string };

export type TReview = {
  id: string;
  orderId?: string | null;
  userId: string;
  productId: string;
  rating: number;
  description: string;
  createdAt: string;
  user?: Pick<TUser, "name">;
  product?: TProduct;
};

export type TOrder = {
  id: string;
  userId: string;
  productId: string;
  qty: number;
  /** Unit price when ordered (null for orders placed before prices were recorded). */
  price?: number | null;
  status: TOrderStatus;
  paymentStatus?: "Pending" | "Paid" | "Failed";
  createdAt: string;
  user?: TUser;
  // The order endpoints include the product's own columns only.
  product?: TProductBase;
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

/** POST /auth/login */
export type TLoginResult = {
  user: TUser;
  token: string;
  refreshToken: string;
};

/** POST /order uses createMany, which only reports how many rows it created. */
export type TCheckoutItem = { productId: string; qty: number };

/** POST /order/quote: the server's price for a cart, in dollars. */
export type TQuote = {
  items: { productId: string; name: string; qty: number; price: number }[];
  subtotal: number;
  vat: number;
  discount: number;
  total: number;
  couponCode: string | null;
};

/** POST /order/checkout */
export type TCheckoutResult = TQuote & { clientSecret: string | null; paymentIntentId: string };

/** POST /order/confirm-payment */
export type TConfirmPaymentResult = { status: string; paid: boolean };

export type TContact = {
  id: string;
  name: string;
  email: string;
  message: string;
  createdAt: string;
};

export type TNewsletter = {
  id: string;
  email: string;
  createdAt: string;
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
