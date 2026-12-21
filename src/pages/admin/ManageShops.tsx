import { Spin } from "antd";
import { content } from "../../components/ui/Loading";
import {
  useChangeShopStatusMutation,
  useGetAllShopQuery,
} from "../../redux/features/shop/shopApi";
import { CustomError } from "../../types/baseQueryApi";
import { toast } from "sonner";
import { TShop } from "../../types/models";

const ManageShops = () => {
  const { data, isLoading, isFetching, isError, error } =
    useGetAllShopQuery(undefined);

  const [updateShop, { isLoading: isupdateshopLoading }] =
  useChangeShopStatusMutation(undefined);

  async function accountSuspendHandler(shopId: string, status: TShop["status"]) {
    // The enum values are case-sensitive: "white" used to be sent here and was rejected.
    const newStatus: TShop["status"] = status === "White" ? "Black" : "White";
    const changedStatus = await updateShop({ shopId, status: newStatus });
    if (changedStatus.data) {
      toast("shop status changed successfully");
    } else {
      toast("something went wrong");
    }
  }
  return (
    <div>
      <div className="container mx-auto">
        {isLoading && isFetching && (
          <Spin tip="Loading" size="large">
            {content}
          </Spin>
        )}
        {isupdateshopLoading && (
          <Spin tip="Loading" size="large">
            {content}
          </Spin>
        )}

        {isError && <p>{(error as CustomError)?.data?.message}</p>}
      </div>
      <div className="container mx-auto">
        <h1 className="dash-title mb-6">Manage Shops</h1>
        <table className="overflow-auto border w-full">
          <thead className="">
            <tr>
              <th className="bg-slate text-shell font-display font-semibold text-left px-4 py-3 first:rounded-tl-[1.4rem] last:rounded-tr-[1.4rem]">Logo</th>
              <th className="bg-slate text-shell font-display font-semibold text-left px-4 py-3 first:rounded-tl-[1.4rem] last:rounded-tr-[1.4rem]">Name</th>
              <th className="bg-slate text-shell font-display font-semibold text-left px-4 py-3 first:rounded-tl-[1.4rem] last:rounded-tr-[1.4rem]">Status</th>
              <th className="bg-slate text-shell font-display font-semibold text-left px-4 py-3 first:rounded-tl-[1.4rem] last:rounded-tr-[1.4rem]">Action</th>
            </tr>
          </thead>
          <tbody>
            {data?.data?.map((item: TShop) => (
              <tr className="border-b" key={item.id}>
                <td className="text-center p-3"><img loading="lazy" className="h-7 object-contain" src={item.logo ?? undefined} alt={item.name}/></td>
                <td className="text-center p-3">{item.name}</td>
                <td className="text-center p-3">{item.status}</td>
                <td className="text-center flex justify-center p-3">
                  <button
                    onClick={() => accountSuspendHandler(item.id, item.status)}
                    className="bg-secondary text-txtColor px-2 py-1"
                  >
                    {item.status === "White" ? "Blacklist" : "Unblock"}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default ManageShops;
