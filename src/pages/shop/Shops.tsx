import { Spin } from "antd";
import { useGetAllShopQuery } from "../../redux/features/shop/shopApi";
import { content } from "../../components/ui/Loading";
import LoadError from "../../components/ui/LoadError";
import Shop from "../../components/ui/Shop";
import { TShop } from "../../types/models";

const Shops = () => {
  const {
    data: allShops,
    isLoading,
    isError,
    error,
    refetch,
  } = useGetAllShopQuery(undefined);
  return (
    <div className="products container mx-auto px-3 py-8">
      <h1 className="font-bold text-3xl mb-5">EcoHub Shops</h1>
      {isLoading && (
        <Spin tip="Loading" size="large">
          {content}
        </Spin>
      )}
      {isError && (
        <LoadError what="shops" error={error} onRetry={refetch} />
      )}
      <div className="flex flex-col gap-5">
        {allShops?.data?.map((itm: TShop) => (
          <Shop key={itm.id} item={itm} />
        ))}
        {!isLoading && !isError && allShops?.data?.length === 0 && (
          <p>No shops yet.</p>
        )}
      </div>
    </div>
  );
};

export default Shops;
