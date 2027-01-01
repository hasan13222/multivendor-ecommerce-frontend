import { skipToken } from "@reduxjs/toolkit/query/react";
import { FiMinus, FiPlus, FiTrash2 } from "react-icons/fi";
import { Link } from "react-router-dom";
import { useCart } from "../../../hooks/useCart";
import { useGetCartProductsQuery } from "../../../redux/features/cart/cartApi";
import { useAppSelector } from "../../../redux/hooks";
import type { TCartItem } from "../../../utils/cartRules";
import ProductImage from "./ProductImage";

const stepper = "flex h-11 w-11 items-center justify-center bg-secondary hover:bg-pebble disabled:opacity-50";

// Always the cart as it is now, so an older summary in the conversation can't show old amounts.
const CartCard = ({ onFollow }: { onFollow: () => void }) => {
  const cart = useCart();
  const cartItems: TCartItem[] = useAppSelector((state) => state.cart.cartItems);
  const ids: string[] = useAppSelector((state) => state.cart.cartItemIds);
  const { data, isLoading, isError, refetch } = useGetCartProductsQuery(ids.length > 0 ? ids : skipToken, {
    refetchOnMountOrArgChange: true,
  });

  if (cartItems.length === 0) {
    return (
      <p className="assistant-card p-4">
        Your cart is empty.{" "}
        <Link to="/products" onClick={onFollow} className="font-semibold text-primary underline">
          Browse products
        </Link>
      </p>
    );
  }
  if (isLoading) return <p className="assistant-card p-4 text-muted">Loading your cart…</p>;
  if (isError) {
    return (
      <p role="alert" className="assistant-card p-4">
        Your cart could not be loaded.{" "}
        <button type="button" onClick={() => void refetch()} className="font-semibold text-primary underline">
          Try again
        </button>
      </p>
    );
  }

  return (
    <div className="assistant-card p-2">
      <ul aria-label="Your cart">
        {cartItems.map(({ productId, qty }) => {
          const product = data?.data.find((item) => item.id === productId);
          if (!product) return null;
          return (
            <li key={productId} className="flex flex-wrap items-center gap-x-3 gap-y-2 p-2">
              <ProductImage src={product.images[0] ?? null} shapeKey={productId} />
              <div className="min-w-0 flex-1">
                <p className="line-clamp-2 font-semibold leading-tight">{product.name}</p>
                <p className="price mt-1 font-display text-sm font-bold text-primary">${product.price}</p>
                {qty > product.stock && (
                  <p className="text-sm text-danger">
                    {product.stock > 0 ? `Only ${product.stock} in stock` : "Out of stock"}
                  </p>
                )}
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  aria-label={`Decrease quantity of ${product.name}`}
                  disabled={qty <= 1}
                  onClick={() => cart.setQty(productId, qty - 1)}
                  className={`pebble-b ${stepper}`}
                >
                  <FiMinus aria-hidden="true" />
                </button>
                <span className="tabular min-w-7 text-center font-semibold" aria-label={`Quantity ${qty}`}>
                  {qty}
                </span>
                <button
                  type="button"
                  aria-label={`Increase quantity of ${product.name}`}
                  disabled={qty >= product.stock}
                  onClick={() => cart.setQty(productId, qty + 1, product.stock)}
                  className={`pebble-d ${stepper}`}
                >
                  <FiPlus aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label={`Remove ${product.name} from cart`}
                  onClick={() => cart.remove(productId)}
                  className="pebble-c flex h-11 w-11 items-center justify-center text-danger hover:bg-danger hover:text-white"
                >
                  <FiTrash2 aria-hidden="true" />
                </button>
              </div>
            </li>
          );
        })}
      </ul>
      <Link
        to="/cart"
        onClick={onFollow}
        className="inline-flex min-h-[2.75rem] items-center px-2 font-semibold text-primary underline"
      >
        Open cart
      </Link>
    </div>
  );
};

export default CartCard;
