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
import { Fragment, useRef, useState } from "react";
import RelatedProducts from "../../components/page/SingleProduct/RelatedProducts";
import { useGetProductReviewQuery } from "../../redux/features/review/reviewApi";
import { useGetCartProductsQuery } from "../../redux/features/cart/cartApi";
import { TReview } from "../../types/models";
import { sanitizeHtml } from "../../utils/sanitizeHtml";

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
        <div className="container mx-auto px-3 py-8">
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
          <div className="singleProduct container mx-auto px-3 pt-3 flex flex-col lg:flex-row lg:items-center gap-8">
            <div className="img_wrapper w-full lg:w-1/2 lg:max-w-[550px] shrink-0">
              <div className="big">
                <img
                  className="w-full max-w-[550px] aspect-[11/8] object-contain"
                  width={550}
                  height={400}
                  src={data?.data?.images[0]}
                  alt={data?.data?.name}
                />
              </div>
              <div className="flex gap-2">
                {data?.data?.images[1] && (
                  <div className="flex-1">
                    <img
                      className="w-full h-[100px] object-contain"
                      src={data?.data?.images[1]}
                      alt={`${data?.data?.name}, view 2`}
                      loading="lazy"
                    />
                  </div>
                )}
                {data?.data?.images[2] && (
                  <div className="flex-1">
                    <img
                      className="w-full h-[100px] object-contain"
                      src={data?.data?.images[2]}
                      alt={`${data?.data?.name}, view 3`}
                      loading="lazy"
                    />
                  </div>
                )}
                {data?.data?.images[3] && (
                  <div className="flex-1">
                    <img
                      className="w-full h-[100px] object-contain"
                      src={data?.data?.images[3]}
                      alt={`${data?.data?.name}, view 4`}
                      loading="lazy"
                    />
                  </div>
                )}
              </div>
            </div>
            <div className="text_wrapper flex flex-col gap-3 min-w-0">
              <h1 className="font-semibold uppercase text-xl">
                {data?.data?.name}{" "}
                {data?.data?.category?.name && (
                  <span className="inline-block px-2 text-[12px] rounded-sm bg-txtColor text-white align-middle normal-case">
                    {data.data.category.name}
                  </span>
                )}
              </h1>

              <p className="max-w-prose">{data?.data?.description}</p>
              <div className="rating">
                <div className="stars pt-[1px] pr-1 App">
                  <Rating
                    placeholderRating={averageRating}
                    emptySymbol={<FaRegStar className="text-primary" />}
                    placeholderSymbol={<FaStar className="text-primary" />}
                    fullSymbol={<FaStar className="text-primary" />}
                    readonly={true}
                  />
                </div>
                <p>(Customer Reviews)</p>
              </div>
              <p className="text-accentDark font-semibold">
                Availability: {data?.data?.stock} in Stock
              </p>
              <p className="price font-bold text-lg">${data?.data?.price}</p>
              <div className="addToCart flex gap-4 items-center">
                <label htmlFor="cart-qty" className="sr-only">
                  Quantity
                </label>
                <input
                  id="cart-qty"
                  min={1}
                  ref={cartQtyRef}
                  defaultValue={1}
                  className="shadow p-2 w-16"
                  type="number"
                />
                <button
                  onClick={addToCartHandler}
                  disabled={
                    (data?.data?.stock ?? 0) - Number(cartQtyRef.current?.value) < 0
                  }
                  className="bg-primary text-white rounded-sm px-6 py-2 hover:bg-txtColor"
                >
                  ADD TO CART
                </button>
              </div>
              <div>
                <Link
                  to={`/products/shop/${data?.data?.shopId}`}
                  className="px-2 py-1 inline-block rounded-sm bg-accentColor text-txtColor hover:bg-txtColor hover:text-white"
                >
                  {data?.data?.shop?.name}
                </Link>
              </div>
            </div>
          </div>

          {/* long description */}
          <div className="container mx-auto px-3 pb-4"
            dangerouslySetInnerHTML={{__html: sanitizeHtml(data?.data?.long_description)}} />

          {/* reviews */}
          <div className="reviews container mx-auto px-3 py-4">
            <h2 className="font-bold text-3xl mb-5">Reviews</h2>

            <div className="review mb-3">
              {reviews?.data?.length === 0 && (
                <p>No Review found for the product</p>
              )}
              {reviews?.data?.map((item: TReview) => (
                <Fragment key={item.id}>
                  <div className="flex gap-4">
                    <img
                      className="h-8 object-contain"
                      src="/user.png"
                      alt="avatar"
                    />
                    <div>
                      <h4 className="font-medium text-sm">{item.user?.name}</h4>
                      <Rating
                        placeholderRating={item.rating}
                        emptySymbol={<FaRegStar className="text-primary" />}
                        placeholderSymbol={<FaStar className="text-primary" />}
                        fullSymbol={<FaStar className="text-primary" />}
                        readonly={true}
                      />
                      <p>{item.description} </p>
                    </div>
                  </div>
                  <hr className="my-3" />
                </Fragment>
              ))}
            </div>
          </div>

          {/* related products */}
          <RelatedProducts category={data?.data?.category?.name ?? ""} />
        </>
      )}
    </>
  );
};

export default SingleProduct;
