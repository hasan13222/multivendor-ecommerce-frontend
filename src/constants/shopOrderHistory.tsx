import type { TableProps } from "antd";
import { TOrderRow } from "../types/models";
import Deliver from "../components/ui/Deliver";

// manage product table
export const shopOrderHistoryColumns: TableProps<TOrderRow>["columns"] = [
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
    title: "Status",
    dataIndex: "status",
    key: "status",
    render: (text) => <span className={text==="Cancelled" ? "text-danger" : text === "Delivered" ? "text-positive" : "text-accentDark"}>{text}</span>,
  },
  {
    title: "Action",
    key: "action",
    render: (_, record) => {
      return <Deliver orderItem={record}/>;
    },
  },
];
