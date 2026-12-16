/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_PAYMENT_PK: string;
  readonly VITE_IMGBB_KEY?: string;
  readonly VITE_DEMO_PASSWORD?: string;
  readonly VITE_DEMO_ADMIN_EMAIL?: string;
  readonly VITE_DEMO_VENDOR_EMAIL?: string;
  readonly VITE_DEMO_CUSTOMER_EMAIL?: string;
}
