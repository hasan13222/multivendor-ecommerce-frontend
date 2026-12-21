import Product from "../../components/ui/Product";
import { Spin } from "antd";
import { TProduct } from "../../types/productType";
import { content } from "../../components/ui/Loading";
import LoadError from "../../components/ui/LoadError";
import BackToTop from "../../components/ui/BackToTop";
import { useState } from "react";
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
      <div className="products container mx-auto px-5 py-10">
        {/* the vendor's own patch of the riverbed */}
        <div className="shop stone-slate flex flex-col sm:flex-row sm:items-center gap-6 sm:gap-8 p-7 sm:p-11">
          <span className="pebble-a flex h-28 w-28 shrink-0 items-center justify-center overflow-hidden bg-shell">
            <img className="h-20 w-20 object-contain" src={shop?.data?.logo || "/store.png"} alt="" />
          </span>
          <div className="min-w-0">
            <h1 className="font-display text-4xl sm:text-5xl font-extrabold tracking-tight text-shell">{shop?.data?.name}</h1>
            <p className="mt-2 max-w-prose text-secondary">{shop?.data?.description}</p>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <span className="chip">
                {shop?.data?._count?.followedShop ?? 0} following
              </span>
              <button
                type="button"
                onClick={shopFollowHandler}
                aria-pressed={Boolean(isShopAlreadyFollowed?.data)}
                className={isShopAlreadyFollowed?.data ? "btn-ghost-stone text-shell [box-shadow:inset_0_0_0_1.5px_rgb(244_243_238/0.6)] hover:text-txtColor" : "btn-stone bg-accentColor hover:bg-shell"}
              >
                {isShopAlreadyFollowed?.data ? "Unfollow" : "Follow"}
              </button>
            </div>
          </div>
        </div>
        <h2 className="section-title mt-14 mb-8">Products</h2>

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
          loader={<p className="mt-8 text-muted">Loading...</p>}
          endMessage={<p className="mt-12 text-center text-muted">No more data to load.</p>}
          style={{ overflow: "visible" }}
        >
          <div className="featured_products grid lg:grid-cols-4 md:grid-cols-3 sm:grid-cols-2 grid-cols-1 gap-x-7 gap-y-9">
            {data?.data?.map((product: TProduct) => (
              <div key={product.id} className="surface lg:[&:nth-child(even)]:mt-6">
                <Product item={product} />
              </div>
            ))}
          </div>
        </InfiniteScroll>
      </div>
      <BackToTop />
    </>
  );
};

export default ShopProducts;
