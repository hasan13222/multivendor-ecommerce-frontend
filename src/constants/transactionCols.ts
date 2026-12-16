import type { TableProps } from "antd";
import { TTransaction } from "../types/models";

// transaction history table
export const transactionHistoryColumns: TableProps<TTransaction>["columns"] = [
  {
    title: "Date",
    dataIndex: "createdAt",
    key: "date",
  },
  {
    title: "Transaction ID",
    dataIndex: "id",
    key: "id",
  },
  {
    title: "Amount",
    dataIndex: "amount",
    key: "amt",
  },  
];
