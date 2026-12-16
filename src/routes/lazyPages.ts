import { lazy } from "react";

// Code-split every page except the home page and the small layout/guard
// components (imported directly in Routes.tsx). MainLayout wraps the outlet
// in <Suspense>, so each chunk shows the standard spinner while it loads.
export const Products = lazy(() => import("../pages/products/Products"));
export const SingleProduct = lazy(() => import("../pages/products/SingleProduct"));
export const Cart = lazy(() => import("../pages/cart/Cart"));
export const Checkout = lazy(() => import("../pages/checkout/Checkout"));
export const ShopProducts = lazy(() => import("../pages/products/ShopProducts"));
export const Login = lazy(() => import("../pages/login/Login"));
export const MyOrder = lazy(() => import("../pages/order/MyOrder"));
export const MyShopOrder = lazy(() => import("../pages/order/MyShopOrder"));
export const Register = lazy(() => import("../pages/register/Register"));
export const ChangePassword = lazy(() => import("../pages/login/ChangePassword"));
export const ForgetPassword = lazy(() => import("../pages/login/ForgetPassword"));
export const ResetPassword = lazy(() => import("../pages/login/ResetPassword"));
export const ManageShop = lazy(() => import("../pages/vendor/ManageShop"));
export const ManageShops = lazy(() => import("../pages/admin/ManageShops"));
export const ManageUsers = lazy(() => import("../pages/admin/ManageUsers"));
export const ManageCategories = lazy(() => import("../pages/admin/ManageCategories"));
export const ManageCoupons = lazy(() => import("../pages/admin/ManageCoupons"));
export const AboutUs = lazy(() => import("../pages/about/AboutUs"));
export const Contact = lazy(() => import("../pages/contact/Contact"));
export const Shops = lazy(() => import("../pages/shop/Shops"));
export const Dashboard = lazy(() => import("../pages/dashboard/Dashboard"));
export const MyTransaction = lazy(() => import("../pages/transaction/MyTransaction"));
export const MyShop = lazy(() => import("../pages/vendor/MyShop"));
export const CancelledOrder = lazy(() => import("../pages/order/CancelledOrder"));
export const OrderToRecieve = lazy(() => import("../pages/order/OrderToRecieve"));
export const MyShopTransaction = lazy(() => import("../pages/transaction/MyShopTransaction"));
export const MyShopCancelledOrder = lazy(() => import("../pages/order/MyShopCancelledOrder"));
export const OrderToDeliver = lazy(() => import("../pages/order/OrderToDeliver"));
