/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_PAYMENT_PK: string;
  // backend base URL, e.g. https://multivendor-ecommerce-server.vercel.app/api
  readonly VITE_API_URL?: string;
  readonly VITE_IMGBB_KEY?: string;
  readonly VITE_DEMO_PASSWORD?: string;
  readonly VITE_DEMO_ADMIN_EMAIL?: string;
  readonly VITE_DEMO_VENDOR_EMAIL?: string;
  readonly VITE_DEMO_CUSTOMER_EMAIL?: string;
}
