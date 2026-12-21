import { Spin } from "antd";
import { content } from "../../components/ui/Loading";
import { CustomError } from "../../types/baseQueryApi";
import {
  useChangeStatusMutation,
  useDeleteAccountMutation,
  useGetAllUserQuery,
} from "../../redux/features/auth/authApi";
import { toast } from "sonner";
import { TUser } from "../../types/models";

const ManageUsers = () => {
  const { data, isLoading, isFetching, isError, error } =
    useGetAllUserQuery(undefined);

  const [changeAccStatus, { isLoading: ischangeStLoading }] =
    useChangeStatusMutation(undefined);

  const [deleteAcc, {isLoading: isDeleteAccLoading}] = useDeleteAccountMutation(undefined)

  async function accountSuspendHandler(id: string, status: TUser["status"]) {
    const newStatus: TUser["status"] = status === "Active" ? "Blocked" : "Active";
    const changedStatus = await changeAccStatus({ id, data: { status: newStatus } });
    if(changedStatus.data){
      toast("user status changed successfully")
    } else{
      toast("something went wrong")
    }
  }
  async function accountDeleteHandler(id:string) {
    const deletedAcc = await deleteAcc(id);
    if(deletedAcc.data){
      toast("user deleted successfully");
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
        {ischangeStLoading && (
          <Spin tip="Loading" size="large">
            {content}
          </Spin>
        )}
        {isDeleteAccLoading && (
          <Spin tip="Loading" size="large">
            {content}
          </Spin>
        )}

        {isError && <p>{(error as CustomError)?.data?.message}</p>}
      </div>
      <div className="container mx-auto">
        <h1 className="dash-title mb-6">Manage Users</h1>
        <table className="overflow-auto border w-full">
          <thead className="">
            <tr>
              <th className="bg-slate text-shell font-display font-semibold text-left px-4 py-3 first:rounded-tl-[1.4rem] last:rounded-tr-[1.4rem]">User Name</th>
              <th className="bg-slate text-shell font-display font-semibold text-left px-4 py-3 first:rounded-tl-[1.4rem] last:rounded-tr-[1.4rem]">User Email</th>
              <th className="bg-slate text-shell font-display font-semibold text-left px-4 py-3 first:rounded-tl-[1.4rem] last:rounded-tr-[1.4rem]">Role</th>
              <th className="bg-slate text-shell font-display font-semibold text-left px-4 py-3 first:rounded-tl-[1.4rem] last:rounded-tr-[1.4rem]">Status</th>
              <th className="bg-slate text-shell font-display font-semibold text-left px-4 py-3 first:rounded-tl-[1.4rem] last:rounded-tr-[1.4rem]">Action</th>
            </tr>
          </thead>
          <tbody>
            {data?.data?.map((item: TUser) => (
              <tr className="border-b" key={item.id}>
                <td className="text-center p-3">{item.name}</td>
                <td className="text-center p-3">{item.email}</td>
                <td className="text-center p-3">{item.role}</td>
                <td className="text-center p-3">{item.status}</td>
                <td className="text-center flex justify-center p-3">
                  <button
                    onClick={() => accountSuspendHandler(item.id, item.status)}
                    className="bg-secondary text-txtColor px-2 py-1"
                  >
                    {item.status === "Active" ? "Suspend" : "Unblock"}
                  </button>
                  /{" "}
                  <button onClick={() => accountDeleteHandler(item.id)} className="btn-danger-stone min-h-0 px-3 py-1.5 text-sm">
                    Delete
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

export default ManageUsers;
