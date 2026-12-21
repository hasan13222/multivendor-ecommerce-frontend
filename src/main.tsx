import React from "react";
import ReactDOM from "react-dom/client";
import "./index.css";
import { RouterProvider } from "react-router-dom";
import router from "./routes/Routes.tsx";
import { Provider } from "react-redux";
import { store } from "./redux/store.ts";
import { Toaster } from "sonner";
import { loadStripe } from "@stripe/stripe-js";
import { Elements } from "@stripe/react-stripe-js";
import { ConfigProvider, Spin } from "antd";
import { antdTheme } from "./theme/antdTheme";
import { brandColors } from "./constants/brandColors";
import RiverLoader from "./components/ui/RiverLoader";

// every loading state in the app: a leaf drifting on the stream
Spin.setDefaultIndicator(<RiverLoader />);

const stripePromise = loadStripe(import.meta.env.VITE_PAYMENT_PK);
const removeLoader = () => {
  const loader = document.getElementById("loading");
  if (loader) loader.remove();
};
ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <Provider store={store}>
      <ConfigProvider theme={antdTheme}>
        <Toaster
          toastOptions={{
            style: {
              background: brandColors.shell,
              color: brandColors.txtColor,
              border: `1px solid ${brandColors.pebble}`,
              borderRadius: "1.2rem 1.5rem 1.1rem 1.6rem",
              fontFamily: "Figtree, ui-sans-serif, system-ui, sans-serif",
            },
          }}
        />

        <Elements stripe={stripePromise}>
          <RouterProvider router={router} />
        </Elements>
      </ConfigProvider>
    </Provider>
  </React.StrictMode>
);
// Call the removeLoader function after rendering
removeLoader();