import { Spin } from "antd";
import { useGetAllShopQuery } from "../../redux/features/shop/shopApi";
import { content } from "../../components/ui/Loading";
import LoadError from "../../components/ui/LoadError";
import Shop from "../../components/ui/Shop";
import { TShop } from "../../types/models";
import StripReveal from "../../components/ui/StripReveal";

const Shops = () => {
  const {
    data: allShops,
    isLoading,
    isError,
    error,
    refetch,
  } = useGetAllShopQuery(undefined);
  return (
    <div className="products container mx-auto px-5 py-10">
      <StripReveal as="h1" className="page-title mb-10">EcoHub Shops</StripReveal>
      {isLoading && (
        <Spin tip="Loading" size="large">
          {content}
        </Spin>
      )}
      {isError && (
        <LoadError what="shops" error={error} onRetry={refetch} />
      )}
      {/* shops sit like stones along a bank: two columns, the second set lower */}
      <ul className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-7">
        {allShops?.data?.map((itm: TShop) => (
          <li key={itm.id} className="surface md:[&:nth-child(even)]:translate-y-10">
            <Shop item={itm} />
          </li>
        ))}
      </ul>
      {!isLoading && !isError && allShops?.data?.length === 0 && (
        <p className="stone max-w-xl p-8 text-lg">No shops yet.</p>
      )}
    </div>
  );
};

export default Shops;
