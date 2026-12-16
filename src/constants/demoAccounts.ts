export type TDemoAccount = { label: "Admin" | "Vendor" | "Customer"; email: string; password: string };

/**
 * Demo logins for the "Admin / Vendor / Customer" quick-fill buttons, from env so no real
 * addresses or passwords live in the source. Buttons appear only for accounts that are set.
 * Anything in VITE_* is public in the bundle: use throwaway demo accounts only.
 */
export const getDemoAccounts = (): TDemoAccount[] => {
  const env = import.meta.env;
  const password = env.VITE_DEMO_PASSWORD;
  if (!password) return [];
  const accounts: [TDemoAccount["label"], string | undefined][] = [
    ["Admin", env.VITE_DEMO_ADMIN_EMAIL],
    ["Vendor", env.VITE_DEMO_VENDOR_EMAIL],
    ["Customer", env.VITE_DEMO_CUSTOMER_EMAIL],
  ];
  return accounts
    .filter((entry): entry is [TDemoAccount["label"], string] => Boolean(entry[1]))
    .map(([label, email]) => ({ label, email, password }));
};
