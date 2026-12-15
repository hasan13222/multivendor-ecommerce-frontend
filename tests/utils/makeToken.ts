type TTokenOptions = {
  role?: "Customer" | "Vendor" | "Admin";
  /** Seconds from now until expiry; negative means already expired. */
  expiresIn?: number;
};

const base64Url = (value: object) =>
  btoa(JSON.stringify(value)).replace(/=+$/, "").replace(/\+/g, "-").replace(/\//g, "_");

/** Builds an unsigned JWT that jwt-decode accepts (the app never verifies signatures). */
export const makeToken = ({ role = "Customer", expiresIn = 3600 }: TTokenOptions = {}) => {
  const header = base64Url({ alg: "HS256", typ: "JWT" });
  const payload = base64Url({
    role,
    email: "test@example.com",
    exp: Math.floor(Date.now() / 1000) + expiresIn,
  });
  return `${header}.${payload}.signature`;
};
