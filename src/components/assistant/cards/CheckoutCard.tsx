import { Link } from "react-router-dom";
import { useAppSelector } from "../../../redux/hooks";
import type { TCartItem } from "../../../utils/cartRules";
import type { TToolOutput } from "../toolOutputs";

type TCheckoutCardProps = { output: TToolOutput<"prepareCheckout">; onFollow: () => void };

const money = (value: number) => `$${value.toFixed(2)}`;

// The server's price for the cart. Buying happens only on the checkout page.
const CheckoutCard = ({ output, onFollow }: TCheckoutCardProps) => {
  const cartItems: TCartItem[] = useAppSelector((state) => state.cart.cartItems);

  if ("error" in output) {
    const link = {
      login_required: { to: "/checkout", label: "Log in to check out" },
      empty_cart: { to: "/products", label: "Browse products" },
      out_of_stock: { to: "/cart", label: "Open cart" },
      unavailable: { to: "/cart", label: "Open cart" },
      invalid_coupon: null,
      failed: null,
    }[output.error];
    return (
      <div className="assistant-card flex flex-col items-start gap-3 p-4">
        <p>{output.message}</p>
        {link && (
          <Link to={link.to} onClick={onFollow} className="btn-moss">
            {link.label}
          </Link>
        )}
      </div>
    );
  }

  const isCurrent =
    cartItems.length === output.items.length &&
    output.items.every((item) =>
      cartItems.some(({ productId, qty }) => productId === item.productId && qty === item.quantity),
    );

  return (
    <div role="group" aria-label="Checkout summary" className="assistant-card flex flex-col gap-3 p-4">
      <ul className="flex flex-col gap-1">
        {output.items.map((item) => (
          <li key={item.productId} className="flex justify-between gap-3">
            <span className="min-w-0 break-words">
              {item.quantity} × {item.name}
            </span>
            <span className="tabular">{money(item.price * item.quantity)}</span>
          </li>
        ))}
      </ul>
      <dl className="tabular grid grid-cols-2 gap-y-1 border-t border-pebble/60 pt-3 [&>dd]:text-right">
        <dt className="text-muted">Subtotal</dt>
        <dd>{money(output.subtotal)}</dd>
        <dt className="text-muted">VAT (15%)</dt>
        <dd>{money(output.vat)}</dd>
        {output.discount > 0 && (
          <>
            <dt className="text-muted">Discount{output.couponCode ? ` (${output.couponCode})` : ""}</dt>
            <dd>-{money(output.discount)}</dd>
          </>
        )}
        <dt className="font-bold">Total</dt>
        <dd className="font-bold">{money(output.total)}</dd>
      </dl>
      {!isCurrent && <p className="text-sm text-danger">Your cart has changed since this summary.</p>}
      <Link
        to="/checkout"
        state={output.couponCode ? { couponCode: output.couponCode } : undefined}
        onClick={onFollow}
        className="btn-moss"
      >
        Go to checkout
      </Link>
      <p className="text-sm text-muted">You pay only when you press Place Order there.</p>
    </div>
  );
};

export default CheckoutCard;
