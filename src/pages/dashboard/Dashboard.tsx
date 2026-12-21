
import {
  useGetMyOrderQuery,
} from "../../redux/features/order/orderApi";
import { Card } from "antd";
import CountUp from "react-countup";
import { getStoredAuth } from "../../utils/auth";
import MySuccessOrder from "../order/MySuccessOrder";
import VendorDashboard from "./VendorDashboard";
import AdminDashboard from "./AdminDashboard";
import { TOrder } from "../../types/models";

const Dashboard = () => {

  const decoded = getStoredAuth();

  const { data: customerProducts } = useGetMyOrderQuery();



  
  return (
    <>
      <h1 className="dash-title mb-6">Dashboard</h1>
      {decoded?.role === "Vendor" && (
        <VendorDashboard/>
      )}
      {decoded?.role === "Customer" && (
        <>
          <Card title="Summary">
            <div className="grid grid-cols-2 gap-4">
              <Card
                type="inner"
                title="My Total Order"
                extra={<a href="my-order">Details</a>}
              >
                <p className="tabular font-display text-3xl font-extrabold text-primary">
                  <CountUp end={customerProducts?.data?.length ?? 0} />
                </p>
              </Card>
              <Card
                type="inner"
                title="Order Successful"
                extra={<a href="my-order">Details</a>}
              >
                <p className="tabular font-display text-3xl font-extrabold text-primary">
                  <CountUp
                    end={
                      customerProducts?.data?.filter(
                        (item: TOrder) => item.status === "Delivered"
                      ).length ?? 0
                    }
                  />
                </p>
              </Card>
            </div>

            {/* successful order */}
            <MySuccessOrder />
          </Card>
        </>
      )}
      {decoded?.role === "Admin" && (
        <AdminDashboard/>
      )}
    </>
  );
};

export default Dashboard;
