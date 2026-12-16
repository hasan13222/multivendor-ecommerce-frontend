import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { CustomError } from "../../types/baseQueryApi";
import { Spin } from "antd";
import { content } from "../ui/Loading";
import { useLocation, useNavigate } from "react-router-dom";
import { useRef, useState } from "react";
import { useLazyGetCouponQuery } from "../../redux/features/coupon/couponApi";
import { CardElement, useElements, useStripe } from "@stripe/react-stripe-js";
import {
  useOrderPaymentMutation,
  usePlaceOrderMutation,
} from "../../redux/features/order/orderApi";
import { useDispatch } from "react-redux";
import { setCart } from "../../redux/features/cart/cartSlice";
import { brandColors } from "../../constants/brandColors";

type TBillingValues = {
  name: string;
  email: string;
  phone: string;
  city: string;
  full_address: string;
  payment_option: string;
};

const CheckoutForm = () => {
  const [loading, setLoading] = useState(false);
  const [discount, setDiscount] = useState(0);
  // get coupon
  const [getCoupon] = useLazyGetCouponQuery();

  const couponRef = useRef<HTMLInputElement>(null);

  const { state } = useLocation();

  const stripe = useStripe();
  const elements = useElements();
  const dispatch = useDispatch();

  const [doPayment, { isLoading, isError, error }] =
    useOrderPaymentMutation(undefined);
  const [doOrder] = usePlaceOrderMutation(undefined);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<TBillingValues>();

  if (isError) {
    console.log(error);
    toast.error((error as CustomError).data.message, {
      duration: 3000,
      position: "top-right",
    });
  }

  const navigate = useNavigate();
  // checkout functionality
  const onSubmit = async (data: TBillingValues) => {
    placeOrder(data);
  };

  async function couponHandler() {
    const code = couponRef.current?.value.trim() ?? "";
    // coupon.data is undefined when the request fails (e.g. an empty code gets a 400).
    const coupon = code ? await getCoupon(code) : undefined;
    const foundCoupon = coupon?.data?.data;
    if (foundCoupon) {
      setDiscount(foundCoupon.discount);
    } else {
      toast.warning("Coupon Code is not valid");
    }
  }

  const placeOrder = async (billingData: TBillingValues) => {
    setLoading(true);
    if (!stripe || !elements) {
      toast.error("Stripe element is not found");
      setLoading(false);
      return;
    }

    const card = elements.getElement(CardElement);

    if (card == null) {
      toast.error("card is not found");
      setLoading(false);
      return;
    }

    // const { error, paymentMethod } = await stripe.createPaymentMethod({
    const { error } = await stripe.createPaymentMethod({
      type: "card",
      card,
    });

    if (error) {
      toast("payment error");
      setLoading(false);
      return;
    }
    const cartItems = localStorage.getItem("cartItems");
    const cartPrds = JSON.parse(cartItems as string);
    const completePayment = await doPayment({
      ...billingData,
      amount: state.totalPrice - discount,
      productId: cartPrds[0].productId,
    });
    const clientSecret = completePayment?.data?.data?.clientSecret;
    if (!clientSecret) {
      toast("Your payment failed");
      setLoading(false);
      return;
    }
    await stripe
      .confirmCardPayment(clientSecret, {
        payment_method: {
          card: card,
          billing_details: {
            name: billingData.name,
            email: billingData.email,
          },
        },
      })
      .then(async function (result) {
        if (result.error) {
          toast("Your payment failed");

          setLoading(false);
        }
        if (result.paymentIntent) {
          const orderResult = await doOrder(JSON.parse(cartItems as string));
          if (orderResult.data?.success) {
            localStorage.removeItem("cartItems");
            setLoading(false);
            dispatch(setCart([]));
            toast("Order Placed Success");
            navigate("/");
          } else {
            setLoading(false);
          }
        }
      });
  };
  return (
    <>
      {/* checkout form */}
      <form
        className="flex flex-col gap-3 max-w-[400px]"
        onSubmit={handleSubmit(onSubmit)}
      >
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
        {/* <div className="flex gap-2">
          <input
            checked
            value="cash"
            className="py-2 border rounded-md px-2"
            type="radio"
            {...register("payment_option", { required: true })}
          />
          <label>Cash On Delivery</label>
        </div>
        <p className="text-danger">
          {errors.payment_option && <span role="alert">This field is required</span>}
        </p> */}
        <div className="gap-2">
          <p>Use "B71" to get Bijoy Dibash discount.</p>
          <br />
          <input
            className="border px-2 py-1 rounded-sm"
            ref={couponRef}
            type="text"
            placeholder="Coupon code"
          />
          <button
            type="button"
            className="bg-orange-300 py-1 px-2"
            onClick={couponHandler}
          >
            Apply
          </button>
        </div>
        <p>You have got ${discount} Disount</p>
        <p>Please pay ${(state.totalPrice - discount).toFixed(2)}</p>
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
          />
        </div>
      </form>

      {isLoading && (
        <Spin tip="Loading" size="large">
          {content}
        </Spin>
      )}
      {loading && (
        <Spin tip="Loading" size="large">
          {content}
        </Spin>
      )}
    </>
  );
};

export default CheckoutForm;
