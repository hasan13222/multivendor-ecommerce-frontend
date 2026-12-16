import type { TCategory } from "./categoryType";
import type { TShop } from "./models";

/** A product's own columns, as returned without relations (cart products, order.product). */
export interface TProductBase {
  id: string;
  shopId: string;
  categoryId: string;
  name: string;
  description?: string | null;
  long_description?: string | null;
  code?: string | null;
  images: string[];
  price: number;
  discount: number;
  discountType?: "Regular" | "Flash";
  stock: number;
}

/** Product list endpoints include the category and each review's rating only. */
export interface TProduct extends TProductBase {
  category: TCategory;
  Reviews: { rating: number }[];
}

/** GET /product/:id also includes the shop. */
export interface TSingleProduct extends TProduct {
  shop: TShop;
}
