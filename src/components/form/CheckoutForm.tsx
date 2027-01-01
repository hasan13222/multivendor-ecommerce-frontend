import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { getErrorMessage } from "../../utils/getErrorMessage";
import { Spin } from "antd";
import { content } from "../ui/Loading";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useEffect, useMemo, useRef, useState } from "react";
import { skipToken } from "@reduxjs/toolkit/query/react";
import { CardElement, useElements, useStripe } from "@stripe/react-stripe-js";
import {
  useCheckoutMutation,
  useConfirmPaymentMutation,
  useGetQuoteQuery,
} from "../../redux/features/order/orderApi";
import { useAppDispatch, useAppSelector } from "../../redux/hooks";
import { setCart } from "../../redux/features/cart/cartSlice";
import { brandColors } from "../../constants/brandColors";
import { TCartItem } from "../../pages/products/SingleProduct";

type TBillingValues = {
  name: string;
  email: string;
  phone: string;
  city: string;
  full_address: string;
};

const money = (value: number | undefined) => `$${(value ?? 0).toFixed(2)}`;

const CheckoutForm = () => {
  const [submitting, setSubmitting] = useState(false);
  // Eco AI hands over the coupon the shopper gave it in router state
  const handedCoupon = (useLocation().state as { couponCode?: unknown } | null)?.couponCode;
  const [couponCode, setCouponCode] = useState(
    typeof handedCoupon === "string" && handedCoupon ? handedCoupon : undefined,
  );
  const couponRef = useRef<HTMLInputElement>(null);

  const stripe = useStripe();
  const elements = useElements();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();

  const { cartItems } = useAppSelector((state) => state.cart);
  const items = useMemo(
    () => (cartItems as TCartItem[]).map(({ productId, qty }) => ({ productId, qty })),
    [cartItems],
  );

  // Totals always come from the server, which prices the cart from the database.
  const {
    data: quote,
    isFetching: quoting,
    isError: quoteFailed,
    error: quoteError,
  } = useGetQuoteQuery(items.length > 0 ? { items, couponCode } : skipToken, {
    // a total cached by the chat may be out of date: always price the cart again here
    refetchOnMountOrArgChange: true,
  });

  // A rejected coupon makes the whole quote fail: report it and price without it.
  useEffect(() => {
    if (quoteFailed && couponCode) {
      toast.warning(getErrorMessage(quoteError, "Coupon Code is not valid"));
      setCouponCode(undefined);
    }
  }, [quoteFailed, quoteError, couponCode]);

  const [checkout] = useCheckoutMutation();
  const [confirmPayment] = useConfirmPaymentMutation();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<TBillingValues>();

  function couponHandler() {
    const code = couponRef.current?.value.trim() ?? "";
    if (!code) {
      toast.warning("Coupon Code is not valid");
      return;
    }
    setCouponCode(code);
  }

  const clearCart = () => {
    localStorage.removeItem("cartItems");
    dispatch(setCart([]));
  };

  const placeOrder = async (billing: TBillingValues) => {
    if (!stripe || !elements) {
      toast.error("Payment form is still loading. Please try again.");
      return;
    }
    const card = elements.getElement(CardElement);
    if (!card) {
      toast.error("Card details are missing");
      return;
    }

    setSubmitting(true);
    try {
      const started = await checkout({
        items,
        couponCode,
        shipping: {
          name: billing.name,
          phone: billing.phone,
          city: billing.city,
          address: billing.full_address,
        },
      }).unwrap();
      const { clientSecret, paymentIntentId } = started.data;
      if (!clientSecret) throw new Error("Payment could not be started");

      const result = await stripe.confirmCardPayment(clientSecret, {
        payment_method: {
          card,
          billing_details: { name: billing.name, email: billing.email, phone: billing.phone },
        },
      });
      if (result.error) {
        toast.error(result.error.message ?? "Your payment failed");
        return;
      }

      // The card was charged. Ask the server to record it now; Stripe's webhook would
      // also do it, so a failure here doesn't lose the order.
      const confirmed = await confirmPayment({ paymentIntentId })
        .unwrap()
        .catch(() => undefined);
      clearCart();
      toast.success(
        confirmed?.data.paid
          ? "Order placed successfully"
          : "Payment received. Your order will appear in a moment.",
      );
      navigate("/my-order");
    } catch (error) {
      toast.error(getErrorMessage(error, "Checkout failed"));
    } finally {
      setSubmitting(false);
    }
  };

  if (items.length === 0) {
    return (
      <div className="stone flex max-w-xl flex-col items-start gap-4 p-8">
        <p className="text-lg">Your cart is empty.</p>
        <Link to="/products" className="btn-moss">
          Browse products
        </Link>
      </div>
    );
  }

  return (
    <>
      <form className="grid gap-8 lg:grid-cols-[1.2fr_1fr] items-start" onSubmit={handleSubmit(placeOrder)}>
        {/* billing details */}
        <fieldset className="min-w-0 stone flex flex-col gap-3 p-6 sm:p-9">
        <h2 className="font-display text-2xl font-bold mb-2">Billing Details</h2>
        <div className="flex flex-col">
          <label className="field-label" htmlFor="checkout-name">Full Name</label>
          <input
            id="checkout-name"
            aria-invalid={errors.name ? true : undefined}
            className="field"
            {...register("name", { required: true })}
          />
          <p className="text-danger text-sm mt-1">
            {errors.name && <span role="alert">This field is required</span>}
          </p>
        </div>
        <div className="flex flex-col">
          <label className="field-label" htmlFor="checkout-email">Email</label>
          <input
            id="checkout-email"
            type="email"
            aria-invalid={errors.email ? true : undefined}
            className="field"
            {...register("email", { required: true })}
          />
          <p className="text-danger text-sm mt-1">
            {errors.email && <span role="alert">This field is required</span>}
          </p>
        </div>
        <div className="flex flex-col">
          <label className="field-label" htmlFor="checkout-phone">Phone Number</label>
          <input
            id="checkout-phone"
            aria-invalid={errors.phone ? true : undefined}
            className="field"
            {...register("phone", { required: true })}
          />
          <p className="text-danger text-sm mt-1">
            {errors.phone && <span role="alert">This field is required</span>}
          </p>
        </div>
        <div className="flex flex-col">
          <label className="field-label" htmlFor="checkout-city">City</label>
          <input
            id="checkout-city"
            aria-invalid={errors.city ? true : undefined}
            className="field"
            {...register("city", { required: true })}
          />
          <p className="text-danger text-sm mt-1">
            {errors.city && <span role="alert">This field is required</span>}
          </p>
        </div>
        <div className="flex flex-col">
          <label className="field-label" htmlFor="checkout-full-address">Delivery Address</label>
          <textarea
            id="checkout-full-address"
            aria-invalid={errors.full_address ? true : undefined}
            className="field"
            {...register("full_address", { required: true })}
          ></textarea>

          <p className="text-danger text-sm mt-1">
            {errors.full_address && <span role="alert">This field is required</span>}
          </p>
        </div>

        </fieldset>

        {/* payment details */}
        <fieldset className="min-w-0 stone-slate flex flex-col gap-5 p-6 sm:p-9 lg:sticky lg:top-28">
        <h2 className="font-display text-2xl font-bold text-shell">Payment Details</h2>
        <div className="flex flex-col gap-3">
          <p className="text-secondary">Use "B71" to get Bijoy Dibash discount.</p>
          <label htmlFor="checkout-coupon" className="sr-only">
            Coupon code
          </label>
          <div className="flex gap-2">
            <input
              id="checkout-coupon"
              className="field min-w-0 flex-1 border-transparent"
              ref={couponRef}
              defaultValue={couponCode}
              type="text"
              placeholder="Coupon code"
            />
            <button type="button" className="btn-stone bg-accentColor hover:bg-shell" onClick={couponHandler}>
              Apply
            </button>
          </div>
        </div>

        <div className="order-summary tabular text-shell" aria-live="polite" aria-busy={quoting}>
          {quoteFailed && !couponCode ? (
            <p className="bg-shell text-danger p-3 [border-radius:1rem_1.2rem_0.9rem_1.3rem]" role="alert">
              {getErrorMessage(quoteError, "Could not price your cart")}
            </p>
          ) : (
            <dl className="grid grid-cols-2 gap-y-2 [&>dt]:text-secondary [&>dt.font-bold]:text-shell [&>dt.font-bold]:border-t [&>dd.font-bold]:border-t [&>.font-bold]:border-shell/25 [&>.font-bold]:pt-3 [&>.font-bold]:mt-1 [&>.font-bold]:text-xl">
              <dt>Subtotal</dt>
              <dd className="text-right">{money(quote?.data?.subtotal)}</dd>
              <dt>Vat (15%)</dt>
              <dd className="text-right">{money(quote?.data?.vat)}</dd>
              <dt>Discount</dt>
              <dd className="text-right">-{money(quote?.data?.discount)}</dd>
              <dt className="font-bold">Total</dt>
              <dd className="text-right font-bold">{money(quote?.data?.total)}</dd>
            </dl>
          )}
        </div>
        <div className="bg-shell px-4 py-4 [border-radius:1rem_1.25rem_1.1rem_1.3rem/1.2rem_1rem_1.3rem_1.1rem]">
        <CardElement
          options={{
            style: {
              base: {
                fontSize: "16px",
                color: brandColors.txtColor,
                "::placeholder": {
                  color: brandColors.muted,
                },
              },
              invalid: {
                color: brandColors.danger,
              },
            },
          }}
        />
        </div>
        <div>
          <input
            className="btn-stone w-full bg-accentColor hover:bg-shell"
            type="submit"
            value="Place Order"
            disabled={submitting || quoting || !quote?.data}
          />
        </div>
        </fieldset>
      </form>

      {submitting && (
        <Spin tip="Loading" size="large">
          {content}
        </Spin>
      )}
    </>
  );
};

export default CheckoutForm;
