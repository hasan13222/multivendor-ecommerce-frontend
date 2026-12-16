import Product from "../../components/ui/Product";
import { Spin } from "antd";
import { TProduct } from "../../types/productType";
import { content } from "../../components/ui/Loading";
import LoadError from "../../components/ui/LoadError";
import BackToTop from "../../components/ui/BackToTop";
import { Fragment, useState } from "react";
import InfiniteScroll from "react-infinite-scroll-component";
import { useParams } from "react-router-dom";
import { skipToken } from "@reduxjs/toolkit/query/react";
import {
  useGetShopProductsQuery,
} from "../../redux/features/product/productApi";
import {
  useCheckShopFollowQuery,
  useFollowShopMutation,
  useGetSingleShopQuery,
  useUnfollowShopMutation,
} from "../../redux/features/shop/shopApi";
import { toast } from "sonner";

const ShopProducts = () => {
  const [hasMore, setHasMore] = useState(true);
  const [postLimit, setPostLimit] = useState(12);

  const { shopId } = useParams();

  const { data, isError, error, isLoading, refetch } =
    useGetShopProductsQuery(shopId ? { limit: postLimit, shopId } : skipToken);

  const { data: shop } = useGetSingleShopQuery(shopId ?? skipToken);
  const { data: isShopAlreadyFollowed } = useCheckShopFollowQuery(shopId ?? skipToken);

  const [followShop,] = useFollowShopMutation(undefined);
  const [unfollowShop,] = useUnfollowShopMutation(undefined);

  async function loadData() {
    if ((data?.data?.length ?? 0) < postLimit) {
      setHasMore(false);
    } else {
      setPostLimit((prev) => prev + 4);
    }
  }

  async function shopFollowHandler() {
    if (!shopId) return;
    let result;
    // isShopAlreadyFollowed is undefined when the check fails (e.g. not logged in).
    if (!isShopAlreadyFollowed?.data) {
      result = await followShop(shopId);
      toast.success(result?.data?.message, {
        duration: 2000,
        position: "top-right",
      });
    } else {
      result = await unfollowShop(shopId);
      toast.success(result?.data?.message, {
        duration: 2000,
        position: "top-right",
      });
    }
     
  }

  return (
    <>
      <div className="products container mx-auto px-3 py-8">
        <div className="shop flex items-center gap-5">
          <img className="h-16 object-contain" src={shop?.data?.logo || "/store.png"} alt="" />
          <div>
            <h1 className="font-semibold text-xl">{shop?.data?.name}</h1>
            <p>{shop?.data?.description}</p>
            <span className="px-2 py-1 text-[12px] rounded-sm border-primary border text-primary">
              {shop?.data?.followedShop?.length ?? 0} following
            </span>
            <br />
            <button
              type="button"
              onClick={shopFollowHandler}
              aria-pressed={Boolean(isShopAlreadyFollowed?.data)}
              className="px-4 py-1 rounded-sm bg-txtColor text-white hover:bg-primary mt-2"
            >
              {isShopAlreadyFollowed?.data ? "Unfollow" : "Follow"}
            </button>
          </div>
        </div>
        <h2 className="font-bold text-3xl my-5">Products</h2>

        {isLoading && (
          <Spin tip="Loading" size="large">
            {content}
          </Spin>
        )}
        {isError && (
          <LoadError what="shop's products" error={error} onRetry={refetch} />
        )}
        <InfiniteScroll
          dataLength={postLimit}
          next={loadData}
          hasMore={hasMore}
          loader={<p>Loading...</p>}
          endMessage={<p>No more data to load.</p>}
        >
          <div className="featured_products grid lg:grid-cols-4 md:grid-cols-3 sm:grid-cols-2 grid-cols-1 gap-7">
            {data?.data?.map((product: TProduct) => (
              <Fragment key={product.id}>
                <Product item={product} />
              </Fragment>
            ))}
          </div>
        </InfiniteScroll>
      </div>
      <BackToTop />
    </>
  );
};

export default ShopProducts;
