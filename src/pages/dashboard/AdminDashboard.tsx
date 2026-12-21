import {
  BarChart,
  Bar,
  Rectangle,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  AreaChart,
  Area,
} from "recharts";
import { useGetAllShopQuery } from "../../redux/features/shop/shopApi";
import AutoSizer from "react-virtualized-auto-sizer";

import { Card } from "antd";
import { useGetAllUserQuery } from "../../redux/features/auth/authApi";
import { useGetCategoriesQuery } from "../../redux/features/category/categoryApi";
import { useGetAllCouponQuery } from "../../redux/features/coupon/couponApi";
import { useEffect, useMemo, useState } from "react";
import CountUp from "react-countup";
import { useGetAllTransactionQuery } from "../../redux/features/transaction/transactionApi";
import { TShop } from "../../types/models";
import { brandColors } from "../../constants/brandColors";
const AdminDashboard = () => {
  const [customerChartData, setCustomerChartData] = useState<
    { type: string; Total: number }[]
  >([]);

  const { data: categories } = useGetCategoriesQuery();

  const { data: coupons } = useGetAllCouponQuery();

  const { data: shops } = useGetAllShopQuery(undefined);

  const { data: users } = useGetAllUserQuery(undefined);

  const { data: transactions } = useGetAllTransactionQuery(undefined);

  const transactionsByMonth = useMemo(() => {
    const months = [
      "Jan",
      "Feb",
      "Mar",
      "Apr",
      "May",
      "Jun",
      "Jul",
      "Aug",
      "Sep",
      "Oct",
      "Nov",
      "Dec",
    ];

    const trsByMonth: Record<string, number> = {};
    months.forEach((item:string) => trsByMonth[item] = 0);
    transactions?.data?.forEach((item) => {
      const month = months[new Date(item?.createdAt).getMonth()];
      trsByMonth[month] = trsByMonth[month] + item?.amount;
    });

    return Object.keys(trsByMonth).map((item: string) => {
      return { month: item, amount: trsByMonth[item] };
    });
  }, [transactions]);


  useEffect(() => {
    const usersPerRole: Record<string, number> = {};
    users?.data?.forEach((item) => {
      usersPerRole[item.role] = (usersPerRole[item.role] ?? 0) + 1;
    });

    const customerChartArray = Object.keys(usersPerRole).map((key: string) => {
      return { type: key, Total: usersPerRole[key] };
    });
    setCustomerChartData(customerChartArray);
  }, [users]);
  return (
    <>
      <Card title="Summary">
        <div className="grid grid-cols-2 gap-4">
          <Card
            type="inner"
            title="Total Categories"
            extra={<a href="manage-category">Manage</a>}
          >
            <p className="tabular font-display text-3xl font-extrabold text-primary">
              <CountUp end={categories?.data?.length ?? 0} />
            </p>
          </Card>
          <Card
            type="inner"
            title="Total Coupons"
            extra={<a href="manage-coupon">Manage</a>}
          >
            <p className="tabular font-display text-3xl font-extrabold text-primary">
              <CountUp end={coupons?.data?.length ?? 0} />
            </p>
          </Card>
          <Card
            type="inner"
            title="Total Users"
            extra={<a href="manage-users">Manage</a>}
          >
            <p className="tabular font-display text-3xl font-extrabold text-primary">
              <CountUp end={users?.data?.length ?? 0} />
            </p>
          </Card>
          <Card
            type="inner"
            title="Total Shops"
            extra={<a href="manage-shops">Manage</a>}
          >
            <p className="tabular font-display text-3xl font-extrabold text-primary">
              <CountUp end={shops?.data?.length ?? 0} />
            </p>
          </Card>
        </div>
      </Card>

      <Card className="px-5">
        <h3 className="font-display text-xl font-bold mb-5">Shopwise Products</h3>
        <table className="overflow-auto w-full">
          <thead className="">
            <tr>
              <th className="bg-slate text-shell font-display font-semibold text-left px-4 py-3 first:rounded-tl-[1.4rem] last:rounded-tr-[1.4rem]">Name</th>
              <th className="bg-slate text-shell font-display font-semibold text-left px-4 py-3 first:rounded-tl-[1.4rem] last:rounded-tr-[1.4rem]">
                No. Of Products
              </th>
            </tr>
          </thead>
          <tbody>
            {shops?.data?.map((item: TShop) => (
              <tr className="border-b border-pebble/40" key={item.id}>
                <td className="text-center p-3">{item.name}</td>
                <td className="text-center p-3">{item?._count?.Product}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      {/* monthwise transaction */}

      <Card className="h-[400px] px-5">
        <h3 className="font-display text-xl font-bold mb-5">Monthwise Transactions</h3>
        <AutoSizer>
          {({ width }) => {
            return (
              <AreaChart
                width={width}
                height={300}
                data={transactionsByMonth}
                margin={{
                  top: 10,
                  right: 30,
                  left: 0,
                  bottom: 0,
                }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke={brandColors.pebble} />
                <XAxis dataKey="month" />
                <YAxis />
                <Tooltip />
                <Area
                  type="monotone"
                  dataKey="amount"
                  stroke={brandColors.primary}
                  fill={brandColors.primary}
                  fillOpacity={0.22}
                  strokeWidth={2}
                />
              </AreaChart>
            );
          }}
        </AutoSizer>
      </Card>

      <Card className="h-[500px] px-5">
        <h3 className="font-display text-xl font-bold mb-5">Site Users</h3>
        <AutoSizer>
          {({ width }) => {
            return (
              <BarChart
                width={width}
                height={400}
                data={customerChartData}
                margin={{
                  top: 5,
                  right: 30,
                  left: 20,
                  bottom: 5,
                }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke={brandColors.pebble} />
                <XAxis dataKey="type" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Bar
                  dataKey="Total"
                  fill={brandColors.slate}
                  radius={[14, 14, 4, 4]}
                  activeBar={<Rectangle fill={brandColors.accentColor} stroke={brandColors.txtColor} />}
                />
              </BarChart>
            );
          }}
        </AutoSizer>
      </Card>
    </>
  );
};

export default AdminDashboard;
