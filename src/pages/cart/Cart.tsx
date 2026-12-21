import StripReveal from "../../components/ui/StripReveal";
import { Spin } from "antd";
import { useGetCartProductsQuery } from "../../redux/features/cart/cartApi";
import { useAppSelector } from "../../redux/hooks";
import { TCartItem } from "../products/SingleProduct";
import { content } from "../../components/ui/Loading";
import { TProductBase } from "../../types/productType";
import { useDispatch } from "react-redux";
import { setCart } from "../../redux/features/cart/cartSlice";
import { toast } from "sonner";
import { AiFillDelete } from "react-icons/ai";
import { Link, useNavigate } from "react-router-dom";
import LoadError from "../../components/ui/LoadError";
import { pebbleShape } from "../../utils/pebbleShape";

const Cart = () => {
  // redux cart state
  const { cartItems, cartItemIds } = useAppSelector((state) => state.cart);

  // get products query those are in cart
  const {
    data: cartProducts,
    isError,
    error,
    isFetching,
    refetch,
  } = useGetCartProductsQuery(cartItemIds);

  const navigate = useNavigate();
  const dispatch = useDispatch();

  // cart item quantity increment handler
  const increaseCartHandler = (productId: string) => {
    const increasedQtyItems = cartItems.map((item: TCartItem) =>
      item.productId === productId ? { ...item, qty: item.qty + 1 } : item
    );
    localStorage.setItem("cartItems", JSON.stringify(increasedQtyItems));
    dispatch(setCart(increasedQtyItems));
  };

  // cart item quantity decrement handler
  const decreaseCartHandler = (productId: string) => {
    const current = cartItems.find((item: TCartItem) => item.productId === productId);
    // Below 1 the item would disappear (and used to corrupt the cart): use Remove for that.
    if (!current || current.qty <= 1) {
      toast("Qty reached the minimum limit");
      return;
    }
    const decreasedQtyItems = cartItems.map((item: TCartItem) =>
      item.productId === productId ? { ...item, qty: item.qty - 1 } : item
    );
    localStorage.setItem("cartItems", JSON.stringify(decreasedQtyItems));
    dispatch(setCart(decreasedQtyItems));
  };

  // remove cart item handler
  const removeCartHandler = (id: string) => {
    const FilterCartItems = cartItems.filter(
      (item: TCartItem) => item.productId !== id
    );

    localStorage.setItem("cartItems", JSON.stringify(FilterCartItems));
    dispatch(setCart(FilterCartItems));
  };

  // calculate subtotal for items added to cart
  const subtotal = (cartProducts?.data ?? []).reduce((acc, item) => {
    const itemIndex = cartItemIds.indexOf(item.id);
    return acc + item.price * (cartItems[itemIndex]?.qty ?? 0);
  }, 0);

  // while changing quantity, check item is stock out or not
  const isAnyCartItemStockOut = cartProducts?.data?.find((item) => {
    const itemIndex = cartItemIds.indexOf(item.id);
    return item.stock < cartItems[itemIndex]?.qty;
  });

  const proceedCheckoutHandler = () => {
    // The checkout page asks the server for the total; nothing is passed along.
    navigate("/checkout");
  };
  return (
    <>
      <div className="products container mx-auto px-5 py-10">
        <StripReveal as="h1" className="page-title mb-8">Cart</StripReveal>
        {cartItems?.length === 0 && (
          <div className="stone flex max-w-xl flex-col items-start gap-4 p-8">
            <p className="text-lg">You have no products in your cart.</p>
            <Link to="/products" className="btn-moss">
              Browse products
            </Link>
          </div>
        )}
        {cartItems?.length > 0 && isFetching && (
          <Spin tip="Loading" size="large">
            {content}
          </Spin>
        )}
        {cartItems?.length > 0 && isError && (
          <LoadError what="items in your cart" error={error} onRetry={refetch} />
        )}

        {cartItems?.length > 0 && !isError && (
          <div className="cart_price grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
            {/* cart products */}
            <div className="cart_products stone overflow-auto lg:col-span-2 w-full p-2 sm:p-4">
              <table className="w-full min-w-[540px] border-separate border-spacing-y-2">
                <caption className="sr-only">Items in your cart</caption>
                <thead>
                <tr className="text-left text-sm text-muted">
                  <th className="px-4 py-2 font-semibold">Items</th>
                  <th className="px-4 py-2 font-semibold">Price</th>
                  <th className="px-4 py-2 font-semibold text-center">Quantity</th>
                  <th className="px-4 py-2 font-semibold">Total</th>
                  <th className="px-4 py-2 font-semibold">Action</th>
                </tr>
                </thead>
                <tbody>
                {cartProducts?.data.map((product: TProductBase) => {
                  const productIndex = cartItemIds.indexOf(product.id);

                  return (
                    <tr key={product.id} id={product.id} className="bg-bgColor/60 [&>td:first-child]:rounded-l-[1.6rem] [&>td:last-child]:rounded-r-[1.6rem]">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-4">
                          <span className={`flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden bg-shell ${pebbleShape(product.id)}`}>
                            <img
                              className="h-14 w-14 object-contain"
                              src={product?.images[0]}
                              alt=""
                              loading="lazy"
                            />
                          </span>
                          <p className="font-display font-bold">{product.name}</p>
                        </div>
                      </td>
                      <td className="px-4 py-3 tabular">
                        ${product.price}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <div className="inline-flex items-center gap-1 bg-shell p-1 [border-radius:1.2rem_1rem_1.3rem_0.9rem/1rem_1.3rem_0.9rem_1.2rem]">
                          <button
                            onClick={() =>
                              decreaseCartHandler(product.id as string)
                            }
                            aria-label={`Decrease quantity of ${product.name}`}
                            className="flex h-8 w-8 items-center justify-center pebble-b bg-secondary font-bold hover:bg-pebble"
                          >
                            -
                          </button>
                          <span className="tabular min-w-8 px-1 font-semibold" aria-live="polite">
                            {cartItems[productIndex]?.qty}
                          </span>
                          <button
                            onClick={() =>
                              increaseCartHandler(product.id as string)
                            }
                            aria-label={`Increase quantity of ${product.name}`}
                            className="flex h-8 w-8 items-center justify-center pebble-d bg-secondary font-bold hover:bg-pebble"
                          >
                            +
                          </button>
                        </div>
                        {isAnyCartItemStockOut?.id === product.id && (
                          <p className="mt-1 text-sm text-danger" role="alert">The Item is stock out</p>
                        )}
                      </td>
                      <td className="px-4 py-3 tabular font-semibold">
                        {cartItems[productIndex]?.qty * product.price}
                      </td>
                      <td className="px-4 py-3">
                        <button
                          onClick={() =>
                            removeCartHandler(product.id as string)
                          }
                          aria-label={`Remove ${product.name} from cart`}
                          className="flex h-9 w-9 items-center justify-center pebble-c text-danger hover:bg-danger hover:text-white"
                        >
                          <AiFillDelete aria-hidden="true" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
                </tbody>
              </table>
            </div>

            {/* price details */}
            <div className="price_details stone-slate p-7 sm:p-9 lg:sticky lg:top-28">
              <h2 className="font-display text-2xl font-bold text-shell mb-5">Price Summary</h2>
              <div className="items tabular">
                <div className="item mb-2 flex justify-between text-secondary">
                  <span>Subtotal</span>
                  <span>${subtotal}</span>
                </div>
                <div className="item mb-2 flex justify-between text-secondary">
                  <span>Vat (15%)</span>
                  <span>${(subtotal * 0.15).toFixed(2)}</span>
                </div>
                <div className="total item flex justify-between border-t border-shell/25 my-4 pt-4 text-xl text-shell">
                  <span className="font-bold">Total</span>
                  <span className="font-bold">
                    ${(subtotal + subtotal * 0.15).toFixed(2)}
                  </span>
                </div>
              </div>
              <button
                onClick={proceedCheckoutHandler}
                disabled={Boolean(isAnyCartItemStockOut)}
                className="btn-stone w-full bg-accentColor hover:bg-shell"
              >
                Proceed to Checkout
              </button>
            </div>
          </div>
        )}
      </div>
    </>
  );
};

export default Cart;
