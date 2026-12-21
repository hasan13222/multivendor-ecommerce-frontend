import { FaStar, FaRegStar } from "react-icons/fa";
import Rating from "react-rating";
import { Link, useParams } from "react-router-dom";
import { skipToken } from "@reduxjs/toolkit/query/react";
import { useGetSingleProductQuery } from "../../redux/features/product/productApi";
import { Modal, Spin } from "antd";
import LoadError from "../../components/ui/LoadError";
import { content } from "../../components/ui/Loading";
import { toast } from "sonner";
import { useAppDispatch, useAppSelector } from "../../redux/hooks";
import { setCart } from "../../redux/features/cart/cartSlice";
import { useRef, useState } from "react";
import RelatedProducts from "../../components/page/SingleProduct/RelatedProducts";
import { useGetProductReviewQuery } from "../../redux/features/review/reviewApi";
import { useGetCartProductsQuery } from "../../redux/features/cart/cartApi";
import { TReview } from "../../types/models";
import { sanitizeHtml } from "../../utils/sanitizeHtml";
import StripReveal from "../../components/ui/StripReveal";
import PriceOdometer from "../../components/ui/PriceOdometer";

// the details surface one after another, top to bottom
const rise = (step: number) => ({ animationDelay: `${180 + step * 90}ms` });

export type TCartItem = {
  productId: string;
  qty: number;
};

const SingleProduct = () => {
  const { productId } = useParams();
  const { data, isLoading, isError, error, refetch } =
    useGetSingleProductQuery(productId ?? skipToken);
  const dispatch = useAppDispatch();
  const cartQtyRef = useRef<HTMLInputElement>(null);

  const [isWarningModalOpen, setIsWarningModalOpen] = useState(false);

  const showModal = () => {
    setIsWarningModalOpen(true);
  };

  const handleOk = () => {
    setIsWarningModalOpen(false);
    const newItem = {
      productId: productId as string,
      qty: Number(cartQtyRef?.current?.value),
    };
    localStorage.setItem("cartItems", JSON.stringify([newItem]));
    dispatch(setCart([newItem]));
    toast.success("The Item added to the cart", { position: "top-right" });
  };

  const handleCancel = () => {
    setIsWarningModalOpen(false);
    return;
  };

  const { cartItemIds } = useAppSelector((state) => state.cart);
  const { data: cartProducts } = useGetCartProductsQuery(cartItemIds);

  const addToCartHandler = () => {
    const newItem = {
      productId: productId as string,
      qty: Number(cartQtyRef?.current?.value),
    };
    const cartItems = localStorage.getItem("cartItems");
    if (!cartItems) {
      localStorage.setItem("cartItems", JSON.stringify([newItem]));
      dispatch(setCart([newItem]));
      toast.success("The Item added to the cart", { position: "top-right" });
    } else {
      // check if shop is different. if different replace or cancel
      const isProductVedorDifferent =
        cartProducts?.data[0]?.shopId !== data?.data?.shopId;
      if (isProductVedorDifferent) {
        showModal();
      } else {
        const parsedPreviousCartItems = JSON.parse(cartItems as string);
        const isItemAlreadyAdded = parsedPreviousCartItems.find(
          (item: TCartItem) => item.productId === productId
        );

        if (isItemAlreadyAdded) {
          toast("The Item is Already In Your Cart");
          return;
        } else {
          parsedPreviousCartItems.push(newItem);

          localStorage.setItem(
            "cartItems",
            JSON.stringify(parsedPreviousCartItems)
          );
          dispatch(setCart(parsedPreviousCartItems));
          toast.success("The Item added to the cart", {
            position: "top-right",
          });
        }
      }
    }
  };

  const productReviews = data?.data?.Reviews ?? [];
  const totalRating = productReviews.reduce((acc, val) => acc + val.rating, 0);
  // No reviews would otherwise divide 0 by 0 and give NaN.
  const averageRating = productReviews.length ? totalRating / productReviews.length : 0;


  // reviews
  const { data: reviews } = useGetProductReviewQuery(productId ?? skipToken);

  return (
    <>
      <Modal
        title="Replace your cart?"
        open={isWarningModalOpen}
        onOk={handleOk}
        onCancel={handleCancel}
        okText="Replace Current Item to the Cart"
        cancelText="Cancel Product to Add"
      >
        <p>You are attempting to add different shop product in your cart.</p>
      </Modal>
      {(isLoading || isError) && (
        <div className="container mx-auto px-5 py-10">
          {isLoading && (
            <Spin tip="Loading" size="large">
              {content}
            </Spin>
          )}
          {isError && (
            <LoadError what="product" error={error} onRetry={refetch} />
          )}
        </div>
      )}
      {data?.data && (
        <>
          <div className="singleProduct container mx-auto px-5 pt-8 lg:pt-12 flex flex-col lg:flex-row lg:items-center gap-10 lg:gap-16">
            <div className="img_wrapper surface w-full lg:w-1/2 lg:max-w-[600px] shrink-0">
              <div className="stone-shadow"><div className="big clip-stone-2 overflow-hidden bg-shell">
                <img
                  className="w-full aspect-[11/9] object-contain p-4 sm:p-8"
                  width={600}
                  height={490}
                  src={data?.data?.images[0]}
                  alt={data?.data?.name}
                />
              </div></div>
              {data?.data?.images.length > 1 && (
                <div className="mt-5 flex gap-4 px-4">
                  {data.data.images.slice(1, 4).map((src, i) => (
                    <div
                      key={src}
                      className={`flex-1 overflow-hidden bg-shell ${["pebble-c", "pebble-d", "pebble-b"][i]} ${i === 1 ? "mt-4" : ""}`}
                    >
                      <img
                        className="w-full h-[100px] object-contain p-2"
                        src={src}
                        alt={`${data?.data?.name}, view ${i + 2}`}
                        loading="lazy"
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="text_wrapper flex flex-col gap-4 min-w-0">
              <div style={rise(0)} className="spec-rise flex flex-wrap items-center gap-3">
                {data?.data?.category?.name && (
                  <span className="chip">{data.data.category.name}</span>
                )}
                {data?.data?.code && (
                  <p className="text-sm text-muted">
                    <span className="font-semibold text-txtColor">Code:</span> {data.data.code}
                  </p>
                )}
              </div>
              <StripReveal as="h1" delay={120} className="page-title">{data?.data?.name}</StripReveal>

              <p style={rise(2)} className="spec-rise max-w-prose text-lg text-muted">{data?.data?.description}</p>
              <div style={rise(3)} className="spec-rise rating flex items-center gap-2 text-accentDark">
                <Rating
                  placeholderRating={averageRating}
                  emptySymbol={<FaRegStar />}
                  placeholderSymbol={<FaStar />}
                  fullSymbol={<FaStar />}
                  readonly={true}
                />
                <p className="text-sm text-muted">(Customer Reviews)</p>
              </div>
              <div style={rise(4)} className="spec-rise flex flex-wrap items-baseline gap-x-6 gap-y-1">
                <PriceOdometer
                  value={data?.data?.price}
                  className="price font-display text-4xl font-extrabold text-primary"
                />
                <p className="tabular text-accentDark font-semibold">
                  Availability: {data?.data?.stock} in Stock
                </p>
              </div>
              <div style={rise(5)} className="spec-rise addToCart stone flex flex-wrap gap-3 items-center self-start p-2 pl-4">
                <label htmlFor="cart-qty" className="text-sm font-semibold">
                  Quantity
                </label>
                <input
                  id="cart-qty"
                  min={1}
                  ref={cartQtyRef}
                  defaultValue={1}
                  className="field w-20 text-center"
                  type="number"
                />
                <button
                  onClick={addToCartHandler}
                  disabled={
                    (data?.data?.stock ?? 0) - Number(cartQtyRef.current?.value) < 0
                  }
                  className="btn-moss px-8"
                >
                  ADD TO CART
                </button>
              </div>
              <p style={rise(6)} className="spec-rise text-muted">
                Sold by{" "}
                <Link
                  to={`/products/shop/${data?.data?.shopId}`}
                  className="font-display font-bold text-txtColor underline decoration-accentColor decoration-2 hover:text-primary"
                >
                  {data?.data?.shop?.name}
                </Link>
              </p>
            </div>
          </div>

          {/* long description */}
          <div className="container mx-auto px-5 pt-14 pb-4">
            <div
              className="long-description stone max-w-4xl p-7 sm:p-10 leading-relaxed"
              dangerouslySetInnerHTML={{__html: sanitizeHtml(data?.data?.long_description)}} />
          </div>

          {/* reviews */}
          <section aria-labelledby="reviews-title" className="reviews container mx-auto px-5 py-10">
            <h2 id="reviews-title" className="section-title mb-6">Reviews</h2>

            <div className="review max-w-3xl flex flex-col gap-4">
              {reviews?.data?.length === 0 && (
                <p className="text-muted">No Review found for the product</p>
              )}
              {reviews?.data?.map((item: TReview, i: number) => (
                <article key={item.id} className={`stone flex gap-4 p-5 ${i % 2 ? "sm:ml-10" : ""}`}>
                  <img
                    className="h-11 w-11 shrink-0 object-cover pebble-c bg-secondary"
                    src="/user.png"
                    alt=""
                  />
                  <div>
                    <h3 className="font-display font-bold">{item.user?.name}</h3>
                    <div className="text-accentDark">
                      <Rating
                        placeholderRating={item.rating}
                        emptySymbol={<FaRegStar />}
                        placeholderSymbol={<FaStar />}
                        fullSymbol={<FaStar />}
                        readonly={true}
                      />
                    </div>
                    <p className="mt-1">{item.description}</p>
                  </div>
                </article>
              ))}
            </div>
          </section>

          {/* related products */}
          <RelatedProducts category={data?.data?.category?.name ?? ""} />
        </>
      )}
    </>
  );
};

export default SingleProduct;
