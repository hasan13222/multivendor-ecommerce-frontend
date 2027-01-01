import type { AppDispatch } from "../../redux/store";
import categoryApi from "../../redux/features/category/categoryApi";
import productApi from "../../redux/features/product/productApi";
import { TProduct } from "../../types/productType";
import {
  describeQuery,
  isEmptyQuery,
  isHelpRequest,
  parseAssistantQuery,
  searchAttempts,
  TAssistantQuery,
} from "../../utils/assistantQuery";
import type { TProductCard, TProductFilters } from "./toolOutputs";

const SHOWN = 3;

export type TKeywordAnswer = {
  text: string;
  results?: { products: TProductCard[]; total: number; filters: TProductFilters };
  links?: { to: string; label: string }[];
};

const toCard = (product: TProduct): TProductCard => ({
  id: product.id,
  name: product.name,
  price: product.price,
  stock: product.stock,
  image: product.images[0] ?? null,
  category: product.category?.name ?? "",
  shopId: product.shopId,
  rating: null,
  reviewCount: 0,
});

const toFilters = ({ searchTerm, category, minPrice, maxPrice, sort }: TAssistantQuery): TProductFilters => ({
  searchTerm: searchTerm || undefined,
  category: category || undefined,
  minPrice,
  maxPrice,
  sort: sort || undefined,
});

// Eco AI without its language model: picks the product words, category and budget out of the
// text and searches the shops. It answers when the model is off, over its limit or unreachable.
export async function keywordAnswer(text: string, dispatch: AppDispatch): Promise<TKeywordAnswer> {
  if (isHelpRequest(text)) {
    return {
      text: "I can only help you find products for now. These pages cover the rest:",
      links: [
        { to: "/my-order", label: "My orders" },
        { to: "/contact", label: "Contact us" },
      ],
    };
  }

  const categories = await dispatch(categoryApi.endpoints.getCategories.initiate(undefined, { subscribe: false }))
    .unwrap()
    .then(({ data }) => data.map((category) => category.name))
    .catch(() => []);
  const asked = parseAssistantQuery(text, categories);
  // "show me popular products" names nothing to search for, but is a fair request
  if (isEmptyQuery(asked) && !/\b(?:popular|best|recommend|suggest|products?)\b/i.test(text)) {
    return { text: "Tell me what you need, like “bamboo brush under $20”, and I’ll look for it." };
  }

  try {
    for (const query of searchAttempts(asked)) {
      const { data, meta } = await dispatch(
        productApi.endpoints.getProducts.initiate({ ...query, limit: SHOWN }, { subscribe: false }),
      ).unwrap();
      if (data.length === 0) continue;
      const total = meta?.total ?? data.length;
      const found = `Here ${total === 1 ? "is" : "are"} ${describeQuery(query)}.`;
      const closest = `I found nothing for “${asked.searchTerm}”. The closest I have is ${describeQuery(query)}.`;
      const popular = "Here are products from the shops people follow most.";
      return {
        text: query.searchTerm !== asked.searchTerm ? closest : isEmptyQuery(asked) ? popular : found,
        results: { products: data.slice(0, SHOWN).map(toCard), total, filters: toFilters(query) },
      };
    }
  } catch {
    return { text: "I couldn’t reach the shops just now. Please try again in a moment." };
  }
  return { text: `I found no match for ${describeQuery(asked)}. Try another word or a wider budget.` };
}
