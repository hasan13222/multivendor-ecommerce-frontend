import { getToolName, type ToolUIPart } from "ai";
import CartCard from "./cards/CartCard";
import CheckoutCard from "./cards/CheckoutCard";
import ProductComparison from "./cards/ProductComparison";
import ProductDetails from "./cards/ProductDetails";
import ProductGrid from "./cards/ProductGrid";
import ReplaceCart from "./cards/ReplaceCart";
import ShopList from "./cards/ShopList";
import { isToolName, isToolOutput, type TProductFilters, type TToolName } from "./toolOutputs";

type TToolResultProps = {
  part: ToolUIPart;
  // the shopper still has to choose between "Replace cart" and "Keep my cart"
  isConfirming: boolean;
  // false once the reply has ended without this result
  isLive: boolean;
  onFollow: () => void;
  onSeeAll: (filters: TProductFilters) => void;
  onAnswerReplace: (replace: boolean) => void;
};

const WORKING: Record<TToolName, string> = {
  searchProducts: "Looking through the shops…",
  getProductDetails: "Looking up the product…",
  compareProducts: "Comparing…",
  getCategories: "Looking through the shops…",
  searchShops: "Looking for shops…",
  getShopDetails: "Looking up the shop…",
  getCart: "Opening your cart…",
  addToCart: "Adding to your cart…",
  updateCartQuantity: "Updating your cart…",
  removeFromCart: "Updating your cart…",
  prepareCheckout: "Pricing your cart…",
  openPage: "Opening the page…",
};

const DONE = { added: "Added", replaced: "Cart replaced with", updated: "Updated:", removed: "Removed" };

const Status = ({ children }: { children: string }) => <p className="px-1 text-sm text-muted">{children}</p>;

// Draws one tool call from its typed result. Refusals have no card: the reply explains them.
const ToolResult = ({ part, isConfirming, isLive, onFollow, onSeeAll, onAnswerReplace }: TToolResultProps) => {
  const name = getToolName(part);
  if (!isToolName(name)) return null;

  if (isConfirming) return <ReplaceCart onAnswer={onAnswerReplace} />;
  if (part.state === "output-error") return <Status>That step didn’t work.</Status>;
  if (part.state !== "output-available") return isLive ? <Status>{WORKING[name]}</Status> : null;

  const { output } = part;
  if (isToolOutput("searchProducts", output) && name === "searchProducts") {
    return "products" in output ? <ProductGrid {...output} onFollow={onFollow} onSeeAll={onSeeAll} /> : null;
  }
  if (name === "getProductDetails" && isToolOutput(name, output)) {
    return "product" in output ? <ProductDetails product={output.product} onFollow={onFollow} /> : null;
  }
  if (name === "compareProducts" && isToolOutput(name, output)) {
    return "products" in output ? <ProductComparison products={output.products} onFollow={onFollow} /> : null;
  }
  if (name === "searchShops" && isToolOutput(name, output)) {
    return <ShopList shops={output.shops} onFollow={onFollow} />;
  }
  if (name === "getShopDetails" && isToolOutput(name, output)) {
    return "shop" in output ? <ShopList shops={[output.shop]} onFollow={onFollow} /> : null;
  }
  if (name === "getCart") return <CartCard onFollow={onFollow} />;
  if (name === "prepareCheckout" && isToolOutput(name, output)) {
    return <CheckoutCard output={output} onFollow={onFollow} />;
  }
  if (
    (name === "addToCart" || name === "updateCartQuantity" || name === "removeFromCart") &&
    isToolOutput(name, output) &&
    "status" in output
  ) {
    if (output.status === "declined") return <Status>Cart kept as it was.</Status>;
    const what = output.name ?? "the product";
    return <Status>{`${DONE[output.status]} ${output.quantity > 0 ? `${output.quantity} × ` : ""}${what}.`}</Status>;
  }
  return null;
};

export default ToolResult;
