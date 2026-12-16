import { jwtDecode } from "jwt-decode";
import { CustomJwtPayload } from "../../types";

export type TRoleName = "Customer" | "Vendor" | "Admin";

/**
 * The logged-in user's token payload, or null when there is no token, it can't be
 * decoded, or it has expired. Never throws, so a corrupted token can't crash the app.
 * (This only decodes the token: the server still checks it on every request.)
 */
export const getStoredAuth = (): CustomJwtPayload | null => {
  const token = localStorage.getItem("token");
  if (!token) return null;
  try {
    const decoded = jwtDecode<CustomJwtPayload>(token);
    if (!decoded.exp || decoded.exp * 1000 <= Date.now()) return null;
    return decoded;
  } catch {
    return null;
  }
};

/** True when logged in with a valid token, and (if roles are given) one of those roles. */
export const hasRole = (...roles: TRoleName[]) => {
  const auth = getStoredAuth();
  if (!auth) return false;
  return roles.length === 0 || roles.includes(auth.role as TRoleName);
};

/** Removes everything tied to the logged-in user from this browser. */
export const clearStoredAuth = () => {
  localStorage.removeItem("token");
  localStorage.removeItem("refreshToken");
};

/** What happens when the session can't be renewed. Replaceable in tests. */
export const sessionEvents = {
  onExpired: () => {
    if (window.location.pathname !== "/login") window.location.assign("/login");
  },
};
