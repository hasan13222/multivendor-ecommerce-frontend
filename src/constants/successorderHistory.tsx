import type { TableProps } from "antd";
import { TOrderRow } from "../types/models";
import Review from "../components/ui/Review";

// manage product table
export const successOrderHistoryColumns: TableProps<TOrderRow>["columns"] = [
  {
    title: "Date",
    dataIndex: "date",
    key: "date",
  },
  {
    title: "Product Name",
    dataIndex: "name",
    key: "name",
    render: (text) => <a>{text}</a>,
  },
  {
    title: "Code",
    dataIndex: "code",
    key: "code",
  },
  {
    title: "Price",
    dataIndex: "price",
    key: "price",
  },
  {
    title: "Qty",
    dataIndex: "qty",
    key: "qty",
  },
  {
    title: "Action",
    key: "action",
    render: (_, record) => {
      return <Review orderItem={record}/>;
    },
  },
];
