import { useState } from "react";
import { toast } from "sonner";
import { getErrorMessage } from "../../../utils/getErrorMessage";
import type { TProductCard } from "../toolOutputs";
import { useAddToCart } from "../useAddToCart";
import ReplaceCart from "./ReplaceCart";

// Adds one unit straight away, without asking the model.
const AddButton = ({ product }: { product: Pick<TProductCard, "id" | "name" | "stock"> }) => {
  const { add } = useAddToCart();
  const [isAdding, setIsAdding] = useState(false);
  const [asksReplace, setAsksReplace] = useState(false);
  const isOut = product.stock < 1;

  const addOne = async (mayReplace = false) => {
    setAsksReplace(false);
    setIsAdding(true);
    try {
      const result = await add(product.id, 1, mayReplace);
      if (result.status === "not_found") toast.warning(`${product.name} is no longer available`);
      else if (result.change.ok) toast.success("The Item added to the cart", { position: "top-right" });
      else if (result.change.reason === "other_shop") setAsksReplace(true);
      else if (result.change.reason === "already_in_cart") toast("The Item is Already In Your Cart");
      else toast.warning(`Only ${result.product.stock} in stock`);
    } catch (error) {
      toast.error(getErrorMessage(error, "The Item could not be added"));
    } finally {
      setIsAdding(false);
    }
  };

  return (
    <>
      <button
        type="button"
        disabled={isOut || isAdding}
        aria-label={isOut ? `${product.name} is out of stock` : `Add ${product.name} to cart`}
        onClick={() => void addOne()}
        className="btn-stone shrink-0 px-3 text-sm"
      >
        {isOut ? "Out of stock" : "Add to cart"}
      </button>
      {asksReplace && (
        <div className="basis-full">
          <ReplaceCart
            productName={product.name}
            onAnswer={(replace) => (replace ? void addOne(true) : setAsksReplace(false))}
          />
        </div>
      )}
    </>
  );
};

export default AddButton;
