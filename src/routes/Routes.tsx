import { createBrowserRouter } from "react-router-dom";
import App from "../App";
import Home from "../pages/home/Home";
import AdminProtected from "../pages/AdminProtected";
import VendorProtected from "../pages/VendorProtected";
import ProtectedPage from "../pages/ProtectedPage";
import DashboardLayout from "../components/layout/DashboardLayout";

import {
  Products,
  SingleProduct,
  Cart,
  Checkout,
  ShopProducts,
  Login,
  MyOrder,
  MyShopOrder,
  Register,
  ChangePassword,
  ForgetPassword,
  ResetPassword,
  ManageShop,
  ManageShops,
  ManageUsers,
  ManageCategories,
  ManageCoupons,
  AboutUs,
  Contact,
  Shops,
  Dashboard,
  MyTransaction,
  MyShop,
  CancelledOrder,
  OrderToRecieve,
  MyShopTransaction,
  MyShopCancelledOrder,
  OrderToDeliver,
} from "./lazyPages";

const router = createBrowserRouter([
  {
    path: "/",
    element: <App />,
    children: [
      {
        index: true,
        element: <Home />,
      },
      {
        path: "dashboard",
        element: (
          <ProtectedPage>
            <DashboardLayout>
              <Dashboard />
            </DashboardLayout>
          </ProtectedPage>
        ),
      },
      {
        path: "products",
        element: <Products />,
      },
      {
        path: "shops",
        element: <Shops />,
      },
      {
        path: "about",
        element: <AboutUs />,
      },
      {
        path: "contact",
        element: <Contact />,
      },
      {
        path: "products/shop/:shopId",
        element: <ShopProducts />,
      },
      {
        path: "products/:productId",
        element: <SingleProduct />,
      },
      {
        path: "manage-category",
        element: (
          <AdminProtected>
            <DashboardLayout>
              <ManageCategories />
            </DashboardLayout>
          </AdminProtected>
        ),
      },
      {
        path: "manage-coupon",
        element: (
          <AdminProtected>
            <DashboardLayout>
              <ManageCoupons />
            </DashboardLayout>
          </AdminProtected>
        ),
      },
      {
        path: "manage-shops",
        element: (
          <AdminProtected>
            <DashboardLayout>
              <ManageShops />
            </DashboardLayout>
          </AdminProtected>
        ),
      },
      {
        path: "manage-users",
        element: (
          <AdminProtected>
            <DashboardLayout>
              <ManageUsers />
            </DashboardLayout>
          </AdminProtected>
        ),
      },
      {
        path: "manage-shop",
        element: (
          <VendorProtected>
            <DashboardLayout>
              <ManageShop />
            </DashboardLayout>
          </VendorProtected>
        ),
      },
      {
        path: "my-shop",
        element: (
          <VendorProtected>
            <DashboardLayout>
              <MyShop />
            </DashboardLayout>
          </VendorProtected>
        ),
      },
      {
        path: "my-order",
        element: (
          <ProtectedPage>
            <DashboardLayout>
              <MyOrder />
            </DashboardLayout>
          </ProtectedPage>
        ),
      },
      {
        path: "my-order-to-recieve",
        element: (
          <ProtectedPage>
            <DashboardLayout>
              <OrderToRecieve />
            </DashboardLayout>
          </ProtectedPage>
        ),
      },
      {
        path: "my-cancelled-order",
        element: (
          <ProtectedPage>
            <DashboardLayout>
              <CancelledOrder />
            </DashboardLayout>
          </ProtectedPage>
        ),
      },
      {
        path: "my-transaction",
        element: (
          <ProtectedPage>
            <DashboardLayout>
              <MyTransaction />
            </DashboardLayout>
          </ProtectedPage>
        ),
      },
      {
        path: "my-shop-order",
        element: (
          <VendorProtected>
            <DashboardLayout>
              <MyShopOrder />
            </DashboardLayout>
          </VendorProtected>
        ),
      },
      {
        path: "my-shop-order-to-deliver",
        element: (
          <VendorProtected>
            <DashboardLayout>
              <OrderToDeliver />
            </DashboardLayout>
          </VendorProtected>
        ),
      },
      {
        path: "my-shop-cancelled-order",
        element: (
          <VendorProtected>
            <DashboardLayout>
              <MyShopCancelledOrder />
            </DashboardLayout>
          </VendorProtected>
        ),
      },
      {
        path: "my-shop-transaction",
        element: (
          <VendorProtected>
            <DashboardLayout>
              <MyShopTransaction />
            </DashboardLayout>
          </VendorProtected>
        ),
      },
      {
        path: "login",
        element: <Login />,
      },
      {
        path: "change-password",
        element: (
          <ProtectedPage>
            <ChangePassword />
          </ProtectedPage>
        ),
      },
      {
        path: "forget-password",
        element: <ForgetPassword />,
      },
      {
        path: "reset-password",
        element: <ResetPassword />,
      },
      {
        path: "register",
        element: <Register />,
      },
      {
        path: "cart",
        element: <Cart />,
      },
      {
        path: "checkout",
        element: (
          <ProtectedPage>
            <Checkout />
          </ProtectedPage>
        ),
      },
    ],
  },
]);

export default router;
