import { Spin, Table } from "antd";
import { content } from "../../components/ui/Loading";
import { TOrder } from "../../types/models";
import { toOrderRow } from "../../utils/orderRows";
import { CustomError } from "../../types/baseQueryApi";
import { useGetMyShopOrderQuery } from "../../redux/features/order/orderApi";
import { shopOrderHistoryColumns } from "../../constants/shopOrderHistory";

const MyShopCancelledOrder = () => {
  // get all products
  const {
    data: products,
    isError,
    error,
    isFetching,
    isLoading,
  } = useGetMyShopOrderQuery({});
  const modifiedData = (products?.data as TOrder[] | undefined)?.map(toOrderRow)

  return (
    <>
      <div className="container mx-auto">
        {isLoading && isFetching && (
          <Spin tip="Loading" size="large">
            {content}
          </Spin>
        )}

        {isError && <p>{(error as CustomError)?.data?.message}</p>}
      </div>
      <div className="manage_products container mx-auto px-3">
      <h2 className="font-bold text-3xl mb-5">Cancelled Order List</h2>
        {/* products table */}
        <div className="overflow-auto">
          <Table
            style={{ minWidth: "750px" }}
            columns={shopOrderHistoryColumns}
            dataSource={modifiedData?.filter((item) => item.status === "Cancelled")}
            rowKey={(record) => record.id}
          />
        </div>
      </div>
    </>
  );
};

export default MyShopCancelledOrder;
