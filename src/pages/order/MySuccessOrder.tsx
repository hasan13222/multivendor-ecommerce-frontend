import { Spin, Table } from "antd";
import { content } from "../../components/ui/Loading";
import { TOrder } from "../../types/models";
import { toOrderRow } from "../../utils/orderRows";
import { CustomError } from "../../types/baseQueryApi";
import { useGetMyOrderQuery } from "../../redux/features/order/orderApi";
import { successOrderHistoryColumns } from "../../constants/successorderHistory";

const MySuccessOrder = () => {
  // get all products
  const {
    data: products,
    isError,
    error,
    isFetching,
    isLoading,
  } = useGetMyOrderQuery({});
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
      <div className="manage_products container mx-auto">
      <h2 className="font-semibold text-base my-3">Your Recent Order</h2>
        {/* products table */}
        <div className="overflow-auto">
          <Table
            style={{ minWidth: "750px" }}
            pagination={false}
            columns={successOrderHistoryColumns}
            dataSource={modifiedData?.filter((item) => item.status === "Delivered").slice(0,5)}
            rowKey={(record) => record.id}
          />
        </div>
      </div>
    </>
  );
};

export default MySuccessOrder;
