import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { CustomError } from "../../types/baseQueryApi";
import { Spin } from "antd";
import { content } from "../ui/Loading";
import { Link, useNavigate } from "react-router-dom";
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

const errorMessage = (error: unknown, fallback: string) =>
  (error as CustomError | undefined)?.data?.message ?? fallback;

const money = (value: number | undefined) => `$${(value ?? 0).toFixed(2)}`;

const CheckoutForm = () => {
  const [submitting, setSubmitting] = useState(false);
  const [couponCode, setCouponCode] = useState<string>();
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
  } = useGetQuoteQuery(items.length > 0 ? { items, couponCode } : skipToken);

  // A rejected coupon makes the whole quote fail: report it and price without it.
  useEffect(() => {
    if (quoteFailed && couponCode) {
      toast.warning(errorMessage(quoteError, "Coupon Code is not valid"));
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
      toast.error(errorMessage(error, (error as Error)?.message || "Checkout failed"));
    } finally {
      setSubmitting(false);
    }
  };

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-start gap-3">
        <p>Your cart is empty.</p>
        <Link to="/products" className="rounded-md bg-primary px-4 py-2 text-white hover:bg-txtColor">
          Browse products
        </Link>
      </div>
    );
  }

  return (
    <>
      <form className="flex flex-col gap-3 max-w-[400px]" onSubmit={handleSubmit(placeOrder)}>
        {/* billing details */}
        <h3 className="font-semibold text-lg">Billing Details</h3>
        <div className="flex flex-col">
          <label htmlFor="checkout-name">Full Name</label>
          <input
            id="checkout-name"
            aria-invalid={errors.name ? true : undefined}
            className="py-2 border rounded-md px-2"
            {...register("name", { required: true })}
          />
          <p className="text-danger">
            {errors.name && <span role="alert">This field is required</span>}
          </p>
        </div>
        <div className="flex flex-col">
          <label htmlFor="checkout-email">Email</label>
          <input
            id="checkout-email"
            type="email"
            aria-invalid={errors.email ? true : undefined}
            className="py-2 border rounded-md px-2"
            {...register("email", { required: true })}
          />
          <p className="text-danger">
            {errors.email && <span role="alert">This field is required</span>}
          </p>
        </div>
        <div className="flex flex-col">
          <label htmlFor="checkout-phone">Phone Number</label>
          <input
            id="checkout-phone"
            aria-invalid={errors.phone ? true : undefined}
            className="py-2 border rounded-md px-2"
            {...register("phone", { required: true })}
          />
          <p className="text-danger">
            {errors.phone && <span role="alert">This field is required</span>}
          </p>
        </div>
        <div className="flex flex-col">
          <label htmlFor="checkout-city">City</label>
          <input
            id="checkout-city"
            aria-invalid={errors.city ? true : undefined}
            className="py-2 border rounded-md px-2"
            {...register("city", { required: true })}
          />
          <p className="text-danger">
            {errors.city && <span role="alert">This field is required</span>}
          </p>
        </div>
        <div className="flex flex-col">
          <label htmlFor="checkout-full-address">Delivery Address</label>
          <textarea
            id="checkout-full-address"
            aria-invalid={errors.full_address ? true : undefined}
            className="py-2 border rounded-md px-2"
            {...register("full_address", { required: true })}
          ></textarea>

          <p className="text-danger">
            {errors.full_address && <span role="alert">This field is required</span>}
          </p>
        </div>

        {/* payment details */}
        <h3 className="font-semibold text-lg">Payment Details</h3>
        <div className="gap-2">
          <p>Use "B71" to get Bijoy Dibash discount.</p>
          <br />
          <label htmlFor="checkout-coupon" className="sr-only">
            Coupon code
          </label>
          <input
            id="checkout-coupon"
            className="border px-2 py-1 rounded-sm"
            ref={couponRef}
            type="text"
            placeholder="Coupon code"
          />
          <button type="button" className="bg-orange-300 py-1 px-2" onClick={couponHandler}>
            Apply
          </button>
        </div>

        <div className="order-summary" aria-live="polite" aria-busy={quoting}>
          {quoteFailed && !couponCode ? (
            <p className="text-danger" role="alert">
              {errorMessage(quoteError, "Could not price your cart")}
            </p>
          ) : (
            <dl className="grid grid-cols-2 gap-1">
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
        <div>
          <input
            className="btn bg-primary text-white hover:bg-black"
            type="submit"
            value="Place Order"
            disabled={submitting || quoting || !quote?.data}
          />
        </div>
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
