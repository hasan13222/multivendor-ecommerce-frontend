import type { TCategory } from "./categoryType";
import type { TReview } from "./models";

export interface TProduct {
  id: string;
  shopId: string,
  categoryId: string,
  category: TCategory;
  name: string,
  description:string;
  code: string,
  images: string[],
  price: number,
  discount: number,
  stock: number,
  Reviews: TReview[],
}

export interface TProductInput extends TProduct {
  picture: FileList;
}

export interface TProductManage {
  id: string;
  name: string;
  code: string;
  price: number;
  qty: number;
}
